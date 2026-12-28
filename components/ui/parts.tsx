import Form from 'next/form';
import Link from 'next/link';
import { TabLink } from '@/components/ui/TabLink';
import { AlertTriangle, Ban, CheckCircle2, Clock, Hourglass, Search, Truck } from 'lucide-react';

const STATUS = {
  awaiting_payment: { icon: Hourglass, label: 'Not paid yet', className: 'bg-slate-200 text-slate-800' },
  processing: { icon: Clock, label: 'To pack', className: 'bg-amber-100 text-amber-900' },
  shipped: { icon: Truck, label: 'On the way', className: 'bg-sky-100 text-sky-900' },
  delivered: { icon: CheckCircle2, label: 'Delivered', className: 'bg-emerald-100 text-emerald-800' },
  cancelled: { icon: Ban, label: 'Cancelled', className: 'bg-red-100 text-red-800' },
};

export function StatusBadge({ status }: { status: keyof typeof STATUS }) {
  const { icon: Icon, label, className } = STATUS[status] ?? STATUS.processing;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${className}`}>
      <Icon className="size-3.5" /> {label}
    </span>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div role="alert" className="mx-5 mt-4 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 md:mx-8">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-semibold">This could not be loaded from the database</p>
        <p>{message}</p>
        <p className="mt-1">
          Check that the Supabase project is running and that <code>supabase/schema.sql</code> has been run,
          then reload.
        </p>
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-14 text-center text-slate-500">{children}</p>;
}

/** Tabs and search as plain links and a form, so they work before the page finishes loading. */
export function ListFilter({ path, q, placeholder, name, value, options }: {
  path: string; q: string; placeholder: string; name: string; value: string;
  options: { value: string; label: string; count?: number; alert?: boolean }[];
}) {
  const href = (v: string) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (v) params.set(name, v);
    return params.size ? `${path}?${params}` : path;
  };
  return (
    <div className="space-y-4">
      <Form action={path} role="search" className="relative max-w-xl">
        {value && <input type="hidden" name={name} value={value} />}
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input key={q} name="q" type="search" defaultValue={q} aria-label={placeholder} placeholder={placeholder} className="field min-h-12 !pl-11" />
      </Form>
      <nav aria-label="Filter" className="-mx-5 flex overflow-x-auto border-b border-slate-200 px-5 [scrollbar-width:none] md:mx-0 md:px-0">
        {options.map((o) => (
          <TabLink key={o.value} href={href(o.value)} current={value === o.value}>
            {o.label}
            {o.count !== undefined && (
              <span className={`tab-count ${o.alert && o.count > 0 ? '!bg-haldi !text-velvet' : ''}`}>{o.count}</span>
            )}
          </TabLink>
        ))}
      </nav>
      {q && (
        <p className="text-slate-600">
          Results for <strong>{q}</strong>. <Link href={value ? `${path}?${name}=${value}` : path} className="link">Clear search</Link>
        </p>
      )}
    </div>
  );
}

export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
  return (
    <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-800 ${className}`}>
      {initials}
    </span>
  );
}

export function Pager({ path, page, total, pageSize, params }: {
  path: string; page: number; total: number; pageSize: number; params: Record<string, string>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  const href = (n: number) => {
    const p = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    if (n > 1) p.set('page', String(n));
    return p.size ? `${path}?${p}` : path;
  };
  return (
    <nav aria-label="Pages" className="flex items-center justify-between">
      {page > 1 ? <Link href={href(page - 1)} className="btn">Previous</Link> : <span />}
      <span className="text-slate-500">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="btn">Next</Link> : <span />}
    </nav>
  );
}
