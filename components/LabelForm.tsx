'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleAlert, Download, ImageDown } from 'lucide-react';
import { saveLabel } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import { LABEL_FIELDS, LOOKS, SHAPES, labelBlanks, sizeOf, type LabelField, type LabelText } from '@/lib/label/fields';
import { downloadLabel, downloadPhoto, makeLabel, type LabelPicture } from '@/lib/label/file';
import { useAction } from '@/lib/use-action';

/** Only what differs from the starting text, so later changes to the price or phone still reach the label. */
const changed = (values: LabelText, defaults: LabelText) =>
  Object.fromEntries(Object.entries(values).filter(([k, v]) => v.trim() !== defaults[k as LabelField].trim())) as Partial<LabelText>;

export function LabelForm({ id, photo, defaults, changes }: {
  id: string; photo: string | null; defaults: LabelText; changes: Partial<LabelText>;
}) {
  const { run, busy, error } = useAction();
  const [values, setValues] = useState<LabelText>({ ...defaults, ...changes });
  const [saved, setSaved] = useState(values);
  const [picture, setPicture] = useState<LabelPicture | null>(null);
  const [problem, setProblem] = useState('');
  const [making, setMaking] = useState('');
  const shown = useRef('');

  useEffect(() => {
    let current = true;
    // Waits for a pause in the typing.
    const timer = setTimeout(async () => {
      try {
        const next = await makeLabel(values);
        if (!current) return URL.revokeObjectURL(next.url);
        if (shown.current) URL.revokeObjectURL(shown.current);
        shown.current = next.url;
        setPicture(next);
        setProblem('');
      } catch (e) {
        if (current) setProblem((e as Error).message);
      }
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [values]);
  useEffect(() => () => { if (shown.current) URL.revokeObjectURL(shown.current); }, []);

  const unsaved = JSON.stringify(values) !== JSON.stringify(saved);
  const blanks = labelBlanks(values);
  const set = (change: Partial<LabelText>) => setValues((v) => ({ ...v, ...change }));

  const field = (name: LabelField) => ({
    id: `l-${name}`, value: values[name], maxLength: LABEL_FIELDS[name], className: 'field',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set({ [name]: e.target.value }),
  });
  const box = (name: LabelField, label: string, more: { rows?: number; hint?: string; wide?: boolean; type?: string; lang?: string } = {}) => (
    <div className={more.wide || more.rows ? 'sm:col-span-2' : ''}>
      <label htmlFor={`l-${name}`} className="label">{label}</label>
      {more.rows ? <textarea rows={more.rows} lang={more.lang} {...field(name)} /> : (
        <input lang={more.lang} dir={more.lang === 'ur' ? 'rtl' : undefined} {...(more.type === 'number' && { type: 'number', min: 2, max: 60, step: 0.1, required: true })} {...field(name)} />
      )}
      {more.hint && <p className="mt-1 text-sm text-slate-500">{more.hint}</p>}
    </div>
  );

  const make = async (what: string, work: () => Promise<void>) => {
    setMaking(what);
    setProblem('');
    try {
      await work();
    } catch (e) {
      setProblem((e as Error).message || 'The file could not be made.');
    } finally {
      setMaking('');
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveLabel(id, changed(values, defaults)), () => setSaved(values));
      }}
      className="grid items-start gap-6 xl:grid-cols-[1fr_1.15fr]"
    >
      <section aria-labelledby="picture" className="panel p-4 md:p-6 xl:sticky xl:top-20 xl:order-2">
        <h2 id="picture" className="text-xl font-bold">Your label</h2>
        <div className="mt-3 grid min-h-48 place-items-center overflow-hidden rounded-lg bg-slate-100">
          {picture
            ? <img src={picture.url} alt={`Label for ${values.name}`} className="max-h-[60vh] w-full object-contain" />
            : <p className="p-8 text-slate-500">{problem ? 'No picture' : 'Drawing the label…'}</p>}
        </div>
        <div className="mt-4 space-y-2">
          {picture && !picture.fits && (
            <p role="status" className="flex gap-2 text-red-700"><CircleAlert className="mt-1 size-4 shrink-0" /> Some words do not fit. Shorten them, or use a bigger label.</p>
          )}
          {picture && picture.fits && picture.smallest < 1.2 && (
            <p role="status" className="flex gap-2 text-amber-800"><CircleAlert className="mt-1 size-4 shrink-0" /> Some words are very small. Print one and check that you can read it.</p>
          )}
          {blanks.length > 0
            ? <p className="flex gap-2 text-amber-800"><CircleAlert className="mt-1 size-4 shrink-0" /> <span>Still blank: {blanks.join(', ')}. Do not print many until these are filled in.</span></p>
            : <p className="flex gap-2 text-emerald-700"><CheckCircle2 className="mt-1 size-4 shrink-0" /> All filled in. Ask the maker to check it before you print many.</p>}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={!!making || !picture} onClick={() => make('pdf', () => downloadLabel(values, `${id}-label`, 'pdf'))} className="btn-primary">
            <Download className="size-4" /> {making === 'pdf' ? 'Making the file…' : 'Download for printing (PDF)'}
          </button>
          <button type="button" disabled={!!making || !picture} onClick={() => make('jpg', () => downloadLabel(values, `${id}-label`, 'jpg'))} className="btn">
            <Download className="size-4" /> {making === 'jpg' ? 'Making the picture…' : 'Label picture'}
          </button>
          {photo && (
            <button type="button" disabled={!!making} onClick={() => make('photo', () => downloadPhoto(photo, `${id}-photo`))} className="btn">
              <ImageDown className="size-4" /> {making === 'photo' ? 'Getting the photo…' : 'Product photo'}
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-slate-500">
          Print at 100% size. The file has 3 mm extra on each side, which the printer cuts off.
        </p>
        <ActionError message={problem} />
      </section>

      <div className="space-y-6">
        <section aria-labelledby="needed" className="card p-5 md:p-6">
          <h2 id="needed" className="text-xl font-bold">Details of this product</h2>
          <p className="text-slate-500">Copy these from the pack or ask the maker. An empty box prints as a line to write on.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {box('net', 'Size, such as 200 ml')}
            {box('mrp', 'MRP')}
            {box('ingredients', 'Ingredients, one per line', { rows: 5, hint: 'If you write them in Products and stock instead, they show here and on the website.' })}
            {box('maker', 'Maker’s name and address', { rows: 2 })}
            {box('licence', 'Maker’s licence number')}
            {box('phone', 'Customer care number', { hint: 'Comes from Store settings.' })}
            {box('address', 'Your business address', { rows: 2, hint: 'If you write it in Store settings, it shows on every label and on the website.' })}
          </div>
        </section>

        <section aria-labelledby="size" className="card p-5 md:p-6">
          <h2 id="size" className="text-xl font-bold">Size of the label</h2>
          <p className="text-slate-500">Measure the straight part of the bottle. Wrap a thread around it once, then measure the thread.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="l-shape" className="label">Shape</label>
              <select
                {...field('shape')}
                onChange={(e) => {
                  const [height_cm, around_cm] = sizeOf(e.target.value);
                  set({ shape: e.target.value, height_cm, around_cm });
                }}
              >
                {Object.entries(SHAPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            {box('height_cm', 'Height, cm', { type: 'number' })}
            {box('around_cm', 'Around, cm', { type: 'number' })}
          </div>
        </section>

        <section aria-labelledby="words" className="card p-5 md:p-6">
          <h2 id="words" className="text-xl font-bold">Words and colour</h2>
          <p className="text-slate-500">Do not promise a cure or new hair growth. The law does not allow it.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {box('name', 'Name')}
            {box('urdu', 'Name in Urdu', { lang: 'ur' })}
            {box('claim', 'What it is for')}
            {box('claim_hi', 'What it is for, in Hindi', { lang: 'hi' })}
            <div className="sm:col-span-2">
              <label htmlFor="l-look" className="label">Colour and picture</label>
              <select {...field('look')}>
                {Object.entries(LOOKS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            {box('use', 'How to use', { rows: 4 })}
            {box('care', 'Take care', { rows: 5 })}
            {box('care_hi', 'Take care, in Hindi', { rows: 3, lang: 'hi' })}
          </div>
        </section>

        <section aria-labelledby="batch" className="card p-5 md:p-6">
          <h2 id="batch" className="text-xl font-bold">This batch</h2>
          <p className="text-slate-500">Change these for every batch, or leave them empty and write on the label by hand.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            {box('batch', 'Batch number')}
            {box('mfg', 'Made on')}
            {box('expiry', 'Use before')}
          </div>
        </section>

        <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-surface p-3 lg:bottom-4">
          <button disabled={busy || !unsaved} className="btn-primary">{busy ? 'Saving…' : 'Save label'}</button>
          <span role="status" className="text-slate-600">{unsaved ? 'You have changes to save' : 'Saved'}</span>
          <button
            type="button" className="link ml-auto min-h-10"
            onClick={() => { if (confirm('Put back the starting text? What you typed on this label is removed when you save.')) setValues(defaults); }}
          >
            Start again
          </button>
          <ActionError message={error} />
        </div>
      </div>
    </form>
  );
}
