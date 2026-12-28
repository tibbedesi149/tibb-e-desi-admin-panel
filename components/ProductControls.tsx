'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import { createProduct, deleteProduct, updateProduct } from '@/app/actions/data';
import { ImageField } from '@/components/ImageField';
import { ActionError } from '@/components/ui/ActionError';
import { Dialog } from '@/components/ui/Dialog';
import { Photo } from '@/components/ui/Photo';
import { Switch } from '@/components/ui/Switch';
import { CATEGORIES } from '@/lib/categories';
import { rupees, slugify } from '@/lib/format';
import type { DbProduct, Variant } from '@/lib/types';
import { useAction } from '@/lib/use-action';

const lines = (value: string) => value.split('\n').map((l) => l.trim()).filter(Boolean);

type ChoiceRow = { key: number; name: string; price: string; mrp: string; units: string };
let nextKey = 0;
const toRow = (v?: Variant): ChoiceRow => ({
  key: nextKey++, name: v?.name ?? '', price: v ? String(v.price) : '', mrp: v ? String(v.original_price) : '', units: String(v?.units ?? 1),
});

/** Choices such as "1 bottle" and "4 bottles", each with its own price. */
function ChoicesField({ rows, onChange }: { rows: ChoiceRow[]; onChange: (rows: ChoiceRow[]) => void }) {
  const set = (key: number, change: Partial<ChoiceRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...change } : r)));
  return (
    <fieldset>
      <legend className="label">Choices (optional), such as 1 bottle and 4 bottles</legend>
      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.key} className="grid grid-cols-3 items-end gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
            <div className="max-sm:col-span-3">
              <label htmlFor={`c-name-${r.key}`} className="label">{i === 0 ? 'Name (shown first)' : 'Name'}</label>
              <input id={`c-name-${r.key}`} required maxLength={60} value={r.name} onChange={(e) => set(r.key, { name: e.target.value })} className="field" />
            </div>
            <div>
              <label htmlFor={`c-price-${r.key}`} className="label">Price, ₹</label>
              <input id={`c-price-${r.key}`} type="number" min={1} step="any" required value={r.price} onChange={(e) => set(r.key, { price: e.target.value })} className="field" />
            </div>
            <div>
              <label htmlFor={`c-mrp-${r.key}`} className="label">MRP, ₹</label>
              <input id={`c-mrp-${r.key}`} type="number" min={0} step="any" value={r.mrp} onChange={(e) => set(r.key, { mrp: e.target.value })} className="field" />
            </div>
            <div>
              <label htmlFor={`c-units-${r.key}`} className="label">Pieces</label>
              <input id={`c-units-${r.key}`} type="number" min={1} step={1} required value={r.units} onChange={(e) => set(r.key, { units: e.target.value })} className="field" />
            </div>
            <button type="button" aria-label={`Remove choice ${r.name || i + 1}`} onClick={() => onChange(rows.filter((x) => x !== r))} className="grid size-11 place-items-center text-red-700">
              <Trash2 className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...rows, toRow()])} disabled={rows.length >= 10} className={`btn ${rows.length ? 'mt-3' : ''}`}>
        <Plus className="size-4" /> Add a choice
      </button>
    </fieldset>
  );
}

function ProductForm({ product: p, onClose }: { product?: DbProduct; onClose: () => void }) {
  const { run, busy, error } = useAction();
  const [image, setImage] = useState(p?.image ?? '');
  const [choices, setChoices] = useState<ChoiceRow[]>(() => (p?.variants ?? []).map(toRow));
  const [unlimited, setUnlimited] = useState(p?.unlimited_stock ?? false);

  return (
    <Dialog title={p ? `Edit ${p.name}` : 'Add product'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          const values: Partial<DbProduct> = {
            name: f.name.trim(), urdu_name: f.urdu_name.trim(), tagline: f.tagline.trim(),
            description: f.description.trim(), how_to_use: f.how_to_use.trim(), care: f.care.trim(), category: f.category,
            ...(choices.length === 0 && { price: Number(f.price), original_price: Number(f.original_price || f.price) }),
            variants: choices.map((c) => ({
              id: '', name: c.name, price: Number(c.price), original_price: Number(c.mrp || c.price), units: Number(c.units),
            })),
            unlimited_stock: unlimited, ...(!unlimited && { stock_quantity: Number(f.stock_quantity) }), benefits: lines(f.benefits),
            ingredients: lines(f.ingredients), image, is_active: f.is_active === 'on',
          };
          run(
            () => (p ? updateProduct(p.id, values) : createProduct({ ...values, id: slugify(f.name) })),
            onClose,
          );
        }}
        className="space-y-5"
      >
        <ImageField value={image} onChange={setImage} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="p-name" className="label">Name</label>
            <input id="p-name" name="name" required maxLength={120} defaultValue={p?.name} className="field" />
          </div>
          <div>
            <label htmlFor="p-urdu" className="label">Name in Urdu</label>
            <input id="p-urdu" name="urdu_name" lang="ur" dir="rtl" maxLength={120} defaultValue={p?.urdu_name ?? ''} className="field" />
          </div>
          <div>
            <label htmlFor="p-tagline" className="label">Short line under the name</label>
            <input id="p-tagline" name="tagline" maxLength={160} defaultValue={p?.tagline ?? ''} className="field" />
          </div>
          <div>
            <label htmlFor="p-category" className="label">Category</label>
            <select id="p-category" name="category" required defaultValue={p?.category ?? ''} className="field">
              <option value="" disabled>Choose</option>
              {[...new Set([...CATEGORIES, ...(p?.category ? [p.category] : [])])].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <ChoicesField rows={choices} onChange={setChoices} />
        <div className="grid gap-4 sm:grid-cols-3">
          {choices.length === 0 && (<>
          <div>
            <label htmlFor="p-price" className="label">Price, ₹</label>
            <input id="p-price" name="price" type="number" min={1} step="any" required defaultValue={p && Number(p.price)} className="field" />
          </div>
          <div>
            <label htmlFor="p-mrp" className="label">MRP, ₹ (optional)</label>
            <input id="p-mrp" name="original_price" type="number" min={0} step="any" defaultValue={p && Number(p.original_price)} className="field" />
          </div>
          </>)}
          <div>
            <label htmlFor="p-stock" className="label">Stock</label>
            <input id="p-stock" name="stock_quantity" type="number" min={0} step={1} required disabled={unlimited} defaultValue={p?.stock_quantity} className="field disabled:opacity-50" />
            <label className="mt-2 flex items-center gap-2">
              <input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} className="size-5 accent-emerald-600" />
              Unlimited stock
            </label>
          </div>
        </div>
        <div>
          <label htmlFor="p-description" className="label">Description</label>
          <textarea id="p-description" name="description" rows={4} defaultValue={p?.description ?? ''} className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="p-ingredients" className="label">Ingredients, one per line</label>
            <textarea id="p-ingredients" name="ingredients" rows={5} defaultValue={p?.ingredients?.join('\n')} className="field" />
          </div>
          <div>
            <label htmlFor="p-benefits" className="label">Benefits, one per line</label>
            <textarea id="p-benefits" name="benefits" rows={5} defaultValue={p?.benefits?.join('\n')} className="field" />
          </div>
        </div>
        <div>
          <label htmlFor="p-use" className="label">How to use it</label>
          <textarea id="p-use" name="how_to_use" rows={2} defaultValue={p?.how_to_use ?? ''} className="field" />
        </div>
        <div>
          <label htmlFor="p-care" className="label">Safety advice (allergies, children, storage)</label>
          <textarea id="p-care" name="care" rows={4} defaultValue={p?.care ?? ''} className="field" />
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_active" defaultChecked={p?.is_active ?? true} className="size-5 accent-emerald-600" />
          Show on the website
        </label>
        <ActionError message={error} />
        <div className="flex flex-wrap justify-between gap-3">
          <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save product'}</button>
          {p && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm(`Delete ${p.name}? This cannot be undone. To hide it for now, untick "Show on the website" instead.`)) {
                  run(() => deleteProduct(p.id), onClose);
                }
              }}
              className="btn-danger"
            >
              Delete product
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

export function AddProduct() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-primary"><Plus className="size-4" /> Add product</button>
      {open && <ProductForm onClose={() => setOpen(false)} />}
    </>
  );
}

const LOW = 20;

/** The stock number with its own save button, shown only once it has changed. */
function StockField({ product: p }: { product: DbProduct }) {
  const { run, busy, error } = useAction();
  const [value, setValue] = useState(String(p.stock_quantity));
  const changed = value !== String(p.stock_quantity);
  const step = (by: number) => setValue(String(Math.max(0, (Number(value) || 0) + by)));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateProduct(p.id, { stock_quantity: Number(value) }));
      }}
    >
      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center rounded-md border border-slate-300 bg-field focus-within:border-emerald-700">
          <button type="button" aria-label={`One less ${p.name}`} disabled={Number(value) <= 0} onClick={() => step(-1)} className="grid size-11 place-items-center disabled:opacity-30">
            <Minus className="size-4" />
          </button>
          <input
            type="number" min={0} step={1} required value={value} onChange={(e) => setValue(e.target.value)}
            aria-label={`Stock of ${p.name}`}
            className="h-11 w-full min-w-0 text-center text-lg font-bold tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button type="button" aria-label={`One more ${p.name}`} onClick={() => step(1)} className="grid size-11 place-items-center">
            <Plus className="size-4" />
          </button>
        </div>
        {changed && <button disabled={busy} className="btn-primary min-h-11">{busy ? 'Saving…' : 'Save'}</button>}
      </div>
      <ActionError message={error} />
    </form>
  );
}

function ProductCard({ product: p, onEdit }: { product: DbProduct; onEdit: () => void }) {
  const { run, busy, error } = useAction();
  const low = !p.unlimited_stock && p.stock_quantity < LOW;

  return (
    <li className="card flex flex-col p-4">
      <button type="button" onClick={onEdit} className="group flex gap-4 text-left">
        <span className={`mehrab relative block h-36 w-29 shrink-0 ${p.image ? 'bg-emerald-100' : 'bg-velvet'} ${p.is_active ? '' : 'opacity-50 grayscale'}`}>
          {p.image ? (
             
            <Photo src={p.image} sizes="116px" />
          ) : (
            <span className="grid size-full place-items-center px-3 pt-6 text-center text-sm text-white">Add a photo</span>
          )}
        </span>
        <span className="min-w-0 flex-1 pt-2">
          <span className="block text-lg font-bold leading-snug group-hover:underline">{p.name}</span>
          {p.urdu_name && <span lang="ur" className="block font-urdu leading-[2.1] text-emerald-700">{p.urdu_name}</span>}
          <span className="block text-slate-500">{p.category ?? 'No category'}</span>
          {p.variants.length > 0 && <span className="block text-sm text-slate-500">{p.variants.map((v) => v.name).join(', ')}</span>}
          <span className="mt-1 block tabular-nums">
            <strong className="text-lg">{rupees(p.price)}</strong>
            {Number(p.original_price) > Number(p.price) && <s className="ml-2 text-slate-500">{rupees(p.original_price)}</s>}
          </span>
        </span>
      </button>

      <div className="mt-auto pt-4">
        <p className={`mb-1.5 text-sm font-semibold ${low && p.stock_quantity <= 0 ? 'text-red-700' : low ? 'text-amber-800' : 'text-slate-600'}`}>
          {p.unlimited_stock ? 'Unlimited stock' : p.stock_quantity <= 0 ? 'Out of stock' : low ? 'Low stock' : 'In stock'}
        </p>
        {!p.unlimited_stock && <StockField key={p.stock_quantity} product={p} />}
        <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
          <Switch
            on={p.is_active} busy={busy} label="On website" about={p.name}
            onClick={() => run(() => updateProduct(p.id, { is_active: !p.is_active }))}
          />
          <span className="flex gap-5">
            <Link href={`/labels/${p.id}`} className="link inline-flex min-h-10 items-center">Label<span className="sr-only"> of {p.name}</span></Link>
            <button type="button" onClick={onEdit} className="link min-h-10">Edit<span className="sr-only"> {p.name}</span></button>
          </span>
        </div>
        <ActionError message={error} />
      </div>
    </li>
  );
}

export function ProductBrowser({ products }: { products: DbProduct[] }) {
  const [tab, setTab] = useState<'all' | 'low' | 'hidden'>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  const tabs = {
    all: { label: 'All', list: products },
    low: { label: 'Needs restocking', list: products.filter((p) => p.is_active && !p.unlimited_stock && p.stock_quantity < LOW) },
    hidden: { label: 'Hidden', list: products.filter((p) => !p.is_active) },
  };
  const q = search.trim().toLowerCase();
  const shown = tabs[tab].list.filter((p) =>
    [p.name, p.urdu_name, p.category, ...(p.ingredients ?? [])].some((t) => t?.toLowerCase().includes(q)) || !q,
  );
  const product = products.find((p) => p.id === editing);

  return (
    <div className="space-y-5">
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input
          type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          aria-label="Find a remedy or herb" placeholder="Find a remedy or herb" className="field min-h-12 !pl-11"
        />
      </div>
      <div role="group" aria-label="Filter" className="-mx-5 flex overflow-x-auto border-b border-slate-200 px-5 md:mx-0 md:px-0">
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className="tab">
            {tabs[t].label}
            <span className={`tab-count ${t === 'low' && tabs.low.list.length > 0 ? '!bg-haldi !text-velvet' : ''}`}>{tabs[t].list.length}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="card px-4 py-14 text-center text-slate-500">
          {q ? 'No remedies match this search.' : tab === 'low' ? `Every remedy has ${LOW} or more in stock.` : tab === 'hidden' ? 'Every remedy is on the website.' : 'Add your first remedy.'}
        </p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {shown.map((p) => <ProductCard key={p.id} product={p} onEdit={() => setEditing(p.id)} />)}
        </ul>
      )}
      {product && <ProductForm product={product} onClose={() => setEditing(null)} />}
    </div>
  );
}
