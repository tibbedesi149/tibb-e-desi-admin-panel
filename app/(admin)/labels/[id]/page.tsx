import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LabelForm } from '@/components/LabelForm';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { ErrorNotice } from '@/components/ui/parts';
import { getLabels } from '@/lib/data';

export default async function LabelPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, result] = await Promise.all([params, getLabels()]);
  const label = result.ok ? result.data.find((l) => l.product.id === id) : undefined;
  if (result.ok && !label) notFound();
  return (
    <>
      <AdminHeader
        title={label ? `${label.product.name} label` : 'Label'}
        subtitle="Changes here are for printing only. The website stays the same."
        action={<Link href="/labels" className="btn">All labels</Link>}
      />
      {label ? (
        <div className="px-5 py-4 md:px-8">
          <LabelForm key={id} id={id} photo={label.product.image} defaults={label.defaults} changes={label.changes} />
        </div>
      ) : (
        <ErrorNotice message={result.ok ? '' : result.error} />
      )}
    </>
  );
}
