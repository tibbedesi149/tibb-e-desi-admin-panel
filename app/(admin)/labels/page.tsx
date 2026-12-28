import Link from 'next/link';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { Photo } from '@/components/ui/Photo';
import { Empty, ErrorNotice } from '@/components/ui/parts';
import { getLabels } from '@/lib/data';
import { labelBlanks } from '@/lib/label/fields';

export default async function LabelsPage() {
  const result = await getLabels();
  return (
    <>
      <AdminHeader title="Labels" subtitle="Fill in a label, see it change, and download it for the printer." />
      {!result.ok ? (
        <ErrorNotice message={result.error} />
      ) : result.data.length === 0 ? (
        <Empty>Add a product first. Its label appears here.</Empty>
      ) : (
        <ul className="grid gap-4 px-5 py-4 md:grid-cols-2 md:px-8 xl:grid-cols-3">
          {result.data.map(({ product: p, defaults, changes }) => {
            const blanks = labelBlanks({ ...defaults, ...changes });
            return (
              <li key={p.id} className="flex">
                <Link href={`/labels/${p.id}`} className="card lift flex w-full items-center gap-4 p-4">
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-emerald-100">
                    {p.image && <Photo src={p.image} sizes="80px" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold leading-snug">{p.name}</span>
                    <span className={`mt-1 flex gap-1.5 text-sm ${blanks.length ? 'text-amber-800' : 'text-emerald-700'}`}>
                      {blanks.length ? <CircleAlert className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
                      {blanks.length ? `Still blank: ${blanks.join(', ')}` : 'All filled in'}
                    </span>
                    {!p.is_active && <span className="block text-sm text-slate-500">Hidden on the website</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
