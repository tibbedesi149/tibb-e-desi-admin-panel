import { ARCH, ART, HERBS, QR, QR_SIZE } from '@/lib/label/art';
import { LOOKS, type LabelText, type Look } from '@/lib/label/fields';

// Draws a wrap-around label as SVG. Each shape is laid out at its own basic size,
// in millimetres, and the whole drawing is scaled to the size that was typed.

/** Extra colour on every side for the printer to cut through, in mm. */
export const BLEED = 3;

const GOLD = '#e9a91f';
const PALE = '#f4efdd';
const CREAM = '#fbf7ea';
const INK = '#0c2620';

/** Letters fall back from Latin to Hindi to Urdu, whatever is typed in a box. */
export const LATIN = "'Label Latin','Label Hindi','Label Urdu'";
export const HINDI = "'Label Hindi','Label Latin'";
export const URDU = "'Label Urdu','Label Latin'";

/** Width of some text at size 1. */
export type Measure = (text: string, weight: number, family: string) => number;

const BASE: Record<string, { w: number; h: number }> = { bottle: { w: 150, h: 105 }, jar: { w: 225, h: 92 }, vial: { w: 50, h: 46 } };

const escape = (s: string) =>
  s.replace(/[\u0000-\u0008\u000b-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface Style { size: number; weight?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; family?: string; spacing?: number; rtl?: boolean }

const text = (x: number, y: number, value: string, s: Style) =>
  `<text x="${x}" y="${y}" font-size="${s.size}" font-family="${s.family ?? LATIN}" font-weight="${s.weight ?? 600}" fill="${s.color ?? INK}" text-anchor="${s.anchor ?? 'start'}"${s.spacing ? ` letter-spacing="${s.spacing}"` : ''}${s.rtl ? ' direction="rtl"' : ''}>${escape(value)}</text>`;

const rule = (x: number, y: number, w: number, thick = 0.15) =>
  `<path d="M${x} ${y}h${w}" stroke="${PALE}" stroke-opacity=".55" stroke-width="${thick}"/>`;

interface Drawn { svg: string; height: number }
type Part = (shrink: number) => Drawn;

export interface LabelDrawing {
  svg: string;
  /** Finished size, and the size with bleed, in mm */
  width: number;
  height: number;
  fits: boolean;
  /** Height of the smallest letters, in mm */
  smallest: number;
}

export function drawLabel(t: LabelText, measure: Measure, fontCss = ''): LabelDrawing {
  const base = BASE[t.shape] ?? BASE.bottle;
  const look = LOOKS[t.look] ?? LOOKS.plain;
  const size = (typed: string, otherwise: number) => {
    const mm = parseFloat(typed) * 10;
    return mm >= 20 && mm <= 600 ? mm : otherwise;
  };
  const width = size(t.around_cm, base.w);
  const height = size(t.height_cm, base.h);
  const scale = Math.min(width / base.w, height / base.h);
  const bleed = BLEED / scale;
  // The layouts below count from 3 mm outside the cut line.
  const W = width / scale + 6;
  const H = height / scale + 6;

  let fits = true;
  let least = 9;

  const wrap = (value: string, max: number, s: Style) => {
    const wide = (line: string) => measure(line, s.weight ?? 500, s.family ?? LATIN) * s.size;
    const lines: string[] = [];
    for (const paragraph of value.split('\n').map((l) => l.trim()).filter(Boolean)) {
      let line = '';
      for (let word of paragraph.split(/\s+/)) {
        if (line && wide(`${line} ${word}`) <= max) { line += ` ${word}`; continue; }
        if (line) lines.push(line);
        // A word longer than the line is cut into pieces.
        while (wide(word) > max && word.length > 1) {
          let n = word.length - 1;
          while (n > 1 && wide(word.slice(0, n)) > max) n--;
          lines.push(word.slice(0, n));
          word = word.slice(n);
        }
        line = word;
      }
      if (line) lines.push(line);
    }
    return lines;
  };

  /** One line, made smaller until it is no wider than max. */
  const line = (x: number, y: number, value: string, max: number, s: Style) => {
    if (!value.trim()) return '';
    const wide = measure(value, s.weight ?? 600, s.family ?? LATIN) * s.size;
    const fitted = Math.min(s.size, (s.size * max) / wide);
    if (fitted < s.size * 0.45) fits = false;
    return text(x, y, value, { ...s, size: fitted });
  };

  /** Stacks parts from top to bottom, making them smaller together until they fit. */
  const column = (top: number, bottom: number, parts: Part[], spread = false) => {
    let shrink = 1;
    const room = bottom - top;
    const total = (k: number) => parts.reduce((sum, p) => sum + p(k).height, 0);
    while (shrink > 0.56 && total(shrink) > room) shrink -= 0.02;
    const drawn = parts.map((p) => p(shrink));
    const used = drawn.reduce((sum, d) => sum + d.height, 0);
    if (used > room + 0.01) fits = false;
    least = Math.min(least, shrink);
    const gap = spread && parts.length > 1 ? Math.min(3, Math.max(0, room - used) / (parts.length - 1)) : 0;
    let y = top;
    return drawn.map((d) => {
      const g = `<g transform="translate(0 ${y})">${d.svg}</g>`;
      y += d.height + gap;
      return g;
    }).join('');
  };

  // Text sizes: k is 1 on a bottle or jar, and smaller on a vial.
  const k = t.shape === 'vial' ? 0.6 : 1;
  const BODY = 2.25 * k;

  /** A heading with a paragraph, or with empty lines to write on. */
  const section = (x: number, w: number, title: string, body: string, blanks: number): Part => (f) => {
    const s = { size: BODY * f, weight: 500, color: PALE };
    const lh = s.size * 1.4;
    const head = text(x, 2.6 * k, title, { size: 3.1 * k * Math.max(f, 0.8), weight: 700, color: GOLD });
    const lines = wrap(body, w, s);
    if (!lines.length) {
      const step = 4.2 * k * f;
      return { svg: head + Array.from({ length: blanks }, (_, i) => rule(x, 2.6 * k + step * (i + 1.2), w, 0.15 * k)).join(''), height: 2.6 * k + step * (blanks + 0.2) + 3 * k * f };
    }
    return { svg: head + lines.map((l, i) => text(x, 6.9 * k * Math.max(f, 0.85) + i * lh, l, s)).join(''), height: 6.9 * k * Math.max(f, 0.85) + (lines.length - 1) * lh + 4.6 * k * f };
  };

  /** Rows such as "Net qty   500 ml". Long values take more lines, empty ones a line to write on. */
  const facts = (x: number, w: number, rows: { name: string; value: string; note?: string; blanks?: number }[]): Part => (f) => {
    const s = { size: 2.05 * k * f, weight: 600, color: PALE };
    const lh = s.size * 1.36;
    const at = (k === 1 ? 14.6 : 7.4) * Math.max(f, 0.75);
    const wide = (word: string) => measure(word, s.weight, LATIN) * s.size;
    let y = s.size;
    let svg = '';
    for (const r of rows) {
      svg += text(x, y, r.name, { ...s, weight: 700, color: GOLD });
      const beside = wrap(r.value, w - at, s);
      // A long address, or a word too wide for the space, reads better across the whole column.
      const across = beside.length > 3 || r.value.split(/\s+/).some((word) => wide(word) > w - at);
      const lines = across ? wrap(r.value, w, s) : beside;
      if (!lines.length) {
        const blanks = r.blanks ?? 1;
        svg += rule(x + at, y + 0.3 * k, w - at, 0.15 * k);
        for (let i = 1; i < blanks; i++) svg += rule(x, y + 0.3 * k + i * 4 * k * f, w, 0.15 * k);
        y += (blanks - 1) * 4 * k * f;
      } else if (lines === beside) {
        svg += lines.map((l, i) => text(x + at, y + i * lh, l, s)).join('');
        y += (lines.length - 1) * lh;
      } else {
        svg += lines.map((l, i) => text(x, y + (i + 1) * lh, l, s)).join('');
        y += lines.length * lh;
      }
      if (r.note) {
        y += s.size * 1.1;
        svg += text(x + at, y, r.note, { ...s, size: s.size * 0.76, weight: 500 });
      }
      y += 4 * k * f;
    }
    return { svg, height: y - s.size + 1.2 * k * f };
  };

  /** The Hindi lines that close the first column. */
  const hindi = (x: number, w: number): Part => (f) => {
    const s = { size: 2.9 * (k === 1 ? 1 : 0.52) * f, weight: 600, color: PALE, family: HINDI };
    const lines = wrap(t.care_hi, w, s);
    return { svg: lines.map((l, i) => text(x, s.size + i * s.size * 1.42, l, s)).join(''), height: lines.length * s.size * 1.42 };
  };

  const qr = (x: number, y: number, w: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${w * 0.05}" fill="#fff"/><path d="${QR}" transform="translate(${x + w * 0.08} ${y + w * 0.08}) scale(${(w * 0.84) / QR_SIZE})" fill="${INK}"/>`;

  const contact = (x: number, y: number, max: number) =>
    line(x, y, 'Order again', max, { size: 2.05, color: PALE }) + line(x, y + 3, 'tibbedesi.com', max, { size: 2.05, color: PALE })
    + (t.phone ? line(x, y + 7.2, 'Customer care', max, { size: 2.05, weight: 700, color: GOLD }) + line(x, y + 10.2, t.phone, max, { size: 2.05, weight: 700, color: GOLD }) : '');

  const madeBy = [
    { name: 'Made by', value: t.maker, blanks: 2 },
    { name: 'Licence no.', value: t.licence },
  ];
  const marketedBy = [
    { name: 'Marketed by', value: 'Tibb-e-Desi' },
    { name: 'Address', value: t.address, blanks: 2 },
  ];
  const pack = [
    { name: 'Net qty', value: t.net },
    { name: 'MRP', value: t.mrp, note: 'incl. of all taxes' },
    { name: 'Batch no.', value: t.batch },
    { name: 'Mfg date', value: t.mfg },
    { name: 'Use before', value: t.expiry },
  ];
  const cx = W / 2;

  function bottle() {
    const L = 9;
    const R = W - 41;
    return frame(look, W, H, bleed, 5.6, 72, H - 27, 1,
      arch(t, look, measure, cx, 10.6, 1)
      + line(cx, H - 15.2, t.claim, 66, { size: 3.9, weight: 700, color: CREAM, anchor: 'middle' })
      + line(cx, H - 9.6, t.claim_hi, 66, { size: 3.5, color: GOLD, anchor: 'middle', family: HINDI })
      + column(12.4, H - 9.5, [section(L, 32.4, 'How to use', t.use, 3), section(L, 32.4, 'Take care', t.care, 3), hindi(L, 32.4)], true)
      + column(12.4, H - 27.2, [section(R, 32, 'Ingredients', list(t.ingredients), 3), facts(R, 32, pack), facts(R, 32, madeBy), facts(R, 32, marketedBy)], true)
      + qr(R, H - 25.6, 14) + contact(R + 15.8, H - 22.6, 16.4));
  }

  function jar() {
    const [A, B, C, E] = [9, 46, cx + 40, cx + 77];
    const w = W - 9 - E;
    return frame(look, W, H, bleed, 5.2, 66, H - 23.5, 1,
      arch(t, look, measure, cx, 9.6, 50 / 56)
      + line(cx, H - 14.6, t.claim, 60, { size: 3.7, weight: 700, color: CREAM, anchor: 'middle' })
      + line(cx, H - 9.2, t.claim_hi, 60, { size: 3.4, color: GOLD, anchor: 'middle', family: HINDI })
      + column(11.4, H - 9, [section(A, 32, 'How to use', t.use, 3), hindi(A, 32)], true)
      + column(11.4, H - 9, [section(B, 33, 'Take care', t.care, 3)])
      + column(11.4, H - 31, [amounts(C, 32)])
      + qr(C, H - 29, 17) + contact(C + 19, H - 24.5, 15)
      + column(11.4, H - 9, [facts(E, w, pack), facts(E, w, madeBy), facts(E, w, marketedBy)], true));
  }

  function vial() {
    const L = 4.6;
    const R = cx + 10.6;
    const w = W - L - R;
    const lines = (value: string, y: number, s: Style) => {
      const all = wrap(value, 20, s);
      return all.length <= 2
        ? all.map((l, i) => line(cx, y + i * s.size * 1.32, l, 20, s)).join('')
        : line(cx, y, value, 20, s);
    };
    return frame(look, W, H, bleed, 4.4, 20.4, 30.6, 0.36,
      arch(t, look, measure, cx, 6.6, 17 / 56)
      + lines(t.claim, 33.6, { size: 1.75, weight: 700, color: CREAM, anchor: 'middle' })
      + lines(t.claim_hi, 39.4, { size: 1.8, color: GOLD, anchor: 'middle', family: HINDI })
      + column(6.4, H - 5.2, [section(L, 13.2, 'How to use', t.use, 2), section(L, 13.2, 'Take care', t.care, 2), hindi(L, 13.2)], true)
      + column(6.4, H - 17.8, [
        facts(R, w, [pack[0], pack[1], { ...pack[2], name: 'Batch' }, { ...pack[3], name: 'Mfg' }, pack[4], { name: 'Contains', value: list(t.ingredients), blanks: 2 },
          { name: 'Made by', value: t.maker }, { name: 'Licence', value: t.licence }, { name: 'Sold by', value: `Tibb-e-Desi${t.address.trim() ? `, ${t.address}` : ''}` }]),
      ])
      + qr(R, H - 17.4, 9.4)
      + (t.phone ? line(R + 10.1, H - 15.2, 'Care:', 3, { size: 1.02, weight: 700, color: GOLD }) + t.phone.split(' ').slice(0, 3).map((p, i) => line(R + 10.1, H - 13.7 + i * 1.5, p, 3, { size: 1.02, weight: 700, color: GOLD })).join('') : ''));
  }

  /** "Honey (44 g)" on each line becomes a small table. Anything else is a paragraph. */
  function amounts(x: number, w: number): Part {
    const rows = t.ingredients.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.match(/^(.+?)\s*\(([\d.]+\s*(?:g|mg|ml|%))\)$/i));
    if (!rows.length || rows.some((r) => !r)) return section(x, w, 'Ingredients', list(t.ingredients), 4);
    return (f) => {
      const s = { size: 2.3 * f, color: PALE };
      const svg = rows.map((r, i) => {
        const y = 11.6 * Math.max(f, 0.85) + i * 4 * f;
        return line(x, y, r![1], w - 8, s) + text(x + w - 1, y, r![2], { ...s, weight: 700, color: GOLD, anchor: 'end' });
      }).join('');
      return {
        svg: text(x, 2.6, 'Ingredients', { size: 3.1, weight: 700, color: GOLD })
          + (t.net ? line(x, 6.6, `in every ${t.net}`, w, { size: 2, weight: 500, color: PALE }) : '') + svg,
        height: 11.6 * Math.max(f, 0.85) + rows.length * 4 * f - 2,
      };
    };
  }

  const body = t.shape === 'jar' ? jar() : t.shape === 'vial' ? vial() : bottle();
  const outer = { w: width + 2 * BLEED, h: height + 2 * BLEED };
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${outer.w}mm" height="${outer.h}mm" viewBox="${3 - bleed} ${3 - bleed} ${W - 6 + 2 * bleed} ${H - 6 + 2 * bleed}"><style>${fontCss}</style>${body}</svg>`,
    width, height, fits, smallest: 2.05 * k * least * scale,
  };
}

const list = (ingredients: string) => ingredients.split('\n').map((l) => l.trim().replace(/,$/, '')).filter(Boolean).join(', ');

/** Ground colour, pattern and gold edges, with enough of each beyond the cut line. */
function frame(look: Look, W: number, H: number, bleed: number, band: number, middle: number, foot: number, pattern: number, body: string) {
  const out = Math.max(0, bleed - 3) + 1;
  return `<defs><pattern id="jali" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="scale(${pattern})"><path d="M4.5 0L5.8 3.2 9 4.5 5.8 5.8 4.5 9 3.2 5.8 0 4.5 3.2 3.2ZM0 0L1.6 1.6M9 0L7.4 1.6M0 9L1.6 7.4M9 9L7.4 7.4" fill="none" stroke="${look.tone}" stroke-width=".32"/><circle cx="4.5" cy="4.5" r=".9" fill="none" stroke="${look.tone}" stroke-width=".28"/></pattern><linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f6cf6a"/><stop offset=".5" stop-color="#dc9a17"/><stop offset="1" stop-color="#f3c65b"/></linearGradient></defs>`
    + `<rect x="${-out}" y="${-out}" width="${W + 2 * out}" height="${H + 2 * out}" fill="${look.ground}"/>`
    + `<rect x="${W / 2 - middle / 2}" width="${middle}" height="${foot}" fill="url(#jali)"/><rect x="${W / 2 - middle / 2}" y="${foot}" width="${middle}" height="${band * 0.09}" fill="${GOLD}"/>`
    + `<rect x="${-out}" y="${-out}" width="${W + 2 * out}" height="${band + out}" fill="url(#gold)"/><rect x="${-out}" y="${H - band}" width="${W + 2 * out}" height="${band + out}" fill="url(#gold)"/>${body}`;
}

/** The two shorter lines a long name splits into. */
function splitName(name: string, wide: (s: string) => number) {
  const words = name.trim().split(/\s+/);
  if (words.length < 2 || wide(name) * 7.8 <= 49) return [name.trim()];
  let best = [name.trim()];
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (Math.max(...pair.map(wide)) < Math.max(...best.map(wide))) best = pair;
  }
  return best;
}

/** The cream arch with the logo, name and picture: 56 mm wide, its top at y. */
function arch(t: LabelText, look: Look, measure: Measure, x: number, y: number, scale: number) {
  const wide = (s: string) => measure(s, 800, LATIN) - 0.04 * s.length;
  const names = splitName(t.name || ' ', wide);
  const two = names.length > 1;
  const size = Math.min(two ? 8.8 : 11.6, 49 / Math.max(0.1, ...names.map(wide)));
  const urdu = Math.min(two ? 4.2 : 5.3, 44 / Math.max(0.1, measure(t.urdu, 600, URDU)));
  const shape = `transform="translate(-28 10.6) scale(${56 / 64})"`;
  return `<g transform="translate(${x} ${y}) scale(${scale}) translate(0 -10.6)"><path d="${ARCH}" transform="translate(-29.5 8.8) scale(${59 / 64} ${71.8 / 80})" fill="url(#gold)"/><path d="${ARCH}" ${shape} fill="${CREAM}"/><clipPath id="in"><path d="${ARCH}" ${shape}/></clipPath>`
    + `<g clip-path="url(#in)"><ellipse cy="84.6" rx="34.7" ry="${two ? 14 : 17}" fill="${look.wash}"/><g transform="translate(0 -5)">${(ART[look.art] ?? ART.plain)(0)}</g></g>`
    + `<g transform="translate(-4.4 17) scale(.1375)"><path d="${ARCH}" fill="${look.ground}"/><path d="${HERBS}" fill="${GOLD}"/></g>`
    + text(0, 34.2, 'Tibb-e-Desi', { size: 5.1, weight: 700, anchor: 'middle', spacing: -0.08 })
    + `<path d="M-19 38h14M5 38h14" stroke="${GOLD}" stroke-width=".4"/><path d="M0 36.6l1.4 1.4-1.4 1.4-1.4-1.4z" fill="${GOLD}"/>`
    + names.map((n, i) => text(0, (two ? 46.6 : 49) + i * 8.7, n, { size, weight: 800, anchor: 'middle', spacing: -0.036 * size })).join('')
    + (t.urdu.trim() ? text(0, two ? 64.6 : 61.3, t.urdu, { size: urdu, color: look.accent, anchor: 'middle', family: URDU, rtl: true }) : '')
    + '</g>';
}
