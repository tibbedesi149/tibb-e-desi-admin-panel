'use client';

import { BLEED, drawLabel, type LabelDrawing, type Measure } from '@/lib/label/draw';
import type { LabelText } from '@/lib/label/fields';

// Turns a label into a picture and a print file, inside the browser: it shapes
// Hindi and Urdu correctly, which PDF tools do not.

const FONTS = [
  { family: 'Label Latin', file: 'jakarta', weight: '200 800' },
  // Holds the rupee sign
  { family: 'Label Latin', file: 'jakarta-ext', weight: '200 800', range: 'U+0100-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0' },
  { family: 'Label Hindi', file: 'mukta-hindi', weight: '600', range: 'U+0900-097F, U+200C-200D, U+25CC' },
  { family: 'Label Urdu', file: 'nastaliq', weight: '600' },
];

const base64 = (bytes: Uint8Array) => {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
};

let fonts: Promise<string> | undefined;

/** Loads the fonts once. A picture of an SVG cannot fetch anything, so they travel inside it. */
function loadFonts() {
  fonts ??= Promise.all(FONTS.map(async ({ family, file, weight, range }) => {
    const res = await fetch(`/fonts/${file}.woff2`);
    if (!res.ok) throw new Error('The label fonts could not be loaded. Check your internet and try again.');
    const bytes = await res.arrayBuffer();
    const face = new FontFace(family, bytes, { weight, ...(range && { unicodeRange: range }) });
    document.fonts.add(await face.load());
    return `@font-face{font-family:'${family}';font-weight:${weight};${range ? `unicode-range:${range};` : ''}src:url(data:font/woff2;base64,${base64(new Uint8Array(bytes))}) format('woff2')}`;
  })).then((css) => css.join(''), (e) => { fonts = undefined; throw e; });
  return fonts;
}

export interface LabelPicture extends LabelDrawing { url: string }

/** The label as an address for an <img>. Release it with URL.revokeObjectURL. */
export async function makeLabel(t: LabelText): Promise<LabelPicture> {
  const css = await loadFonts();
  const ctx = document.createElement('canvas').getContext('2d')!;
  const measure: Measure = (text, weight, family) => {
    ctx.font = `${weight} 100px ${family}`;
    return ctx.measureText(text).width / 100;
  };
  const label = drawLabel(t, measure, css);
  return { ...label, url: URL.createObjectURL(new Blob([label.svg], { type: 'image/svg+xml' })) };
}

/** Draws the label at 600 dots per inch, or a little less when it is very large. */
async function toJpeg(label: LabelPicture) {
  const w = label.width + 2 * BLEED;
  const h = label.height + 2 * BLEED;
  // Phones refuse pictures of more than about 16 million dots.
  const perMm = Math.min(600 / 25.4, Math.sqrt(16_000_000 / (w * h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * perMm);
  canvas.height = Math.round(h * perMm);
  const ctx = canvas.getContext('2d')!;
  const img = new Image();
  img.src = label.url;
  await img.decode();
  // Safari may draw the first time before the fonts inside the picture are ready.
  for (let i = 0; i < 2; i++) {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await new Promise((r) => setTimeout(r, 150));
  }
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.95));
  if (!blob) throw new Error('This phone could not make the file. Try on a computer.');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

/** One page at the exact size with bleed, and the cut line marked for the printer. */
async function toPdf(label: LabelPicture) {
  const jpeg = await toJpeg(label);
  const pt = (mm: number) => ((mm * 72) / 25.4).toFixed(3);
  const [w, h] = [label.width + 2 * BLEED, label.height + 2 * BLEED];
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (n: number, ...parts: (string | Uint8Array)[]) => {
    offsets[n] = length;
    add(`${n} 0 obj\n`);
    parts.forEach(add);
    add('\nendobj\n');
  };
  const draw = `q ${pt(w)} 0 0 ${pt(h)} 0 0 cm /Label Do Q`;
  add('%PDF-1.4\n');
  object(1, '<</Type/Catalog/Pages 2 0 R>>');
  object(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  object(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(w)} ${pt(h)}]/BleedBox[0 0 ${pt(w)} ${pt(h)}]/TrimBox[${pt(BLEED)} ${pt(BLEED)} ${pt(w - BLEED)} ${pt(h - BLEED)}]/Resources<</XObject<</Label 4 0 R>>>>/Contents 5 0 R>>`);
  object(4, `<</Type/XObject/Subtype/Image/Width ${jpeg.width}/Height ${jpeg.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.bytes.length}>>\nstream\n`, jpeg.bytes, '\nendstream');
  object(5, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  const start = length;
  add(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

/** Saves a file on a computer or phone, or through the Android app. */
export async function saveBlob(name: string, blob: Blob) {
  if (window.TibbApp) {
    if (!window.TibbApp.saveData) throw new Error('Install the new version of the app to save this, or open admin.tibbedesi.com in Chrome.');
    window.TibbApp.saveData(name, blob.type, base64(new Uint8Array(await blob.arrayBuffer())));
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadLabel(t: LabelText, name: string, kind: 'pdf' | 'jpg') {
  const label = await makeLabel(t);
  try {
    const blob = kind === 'pdf' ? await toPdf(label) : new Blob([(await toJpeg(label)).bytes as BlobPart], { type: 'image/jpeg' });
    await saveBlob(`${name}.${kind}`, blob);
  } finally {
    URL.revokeObjectURL(label.url);
  }
}

export async function downloadPhoto(src: string, name: string) {
  const res = await fetch(src);
  const blob = res.ok ? await res.blob() : null;
  if (!blob?.type.startsWith('image/')) throw new Error('The photo could not be downloaded.');
  await saveBlob(`${name}.${blob.type.split('/')[1].replace('jpeg', 'jpg')}`, blob);
}
