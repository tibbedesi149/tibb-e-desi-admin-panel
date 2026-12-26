import { listSubscribers } from '@/app/actions/data';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { ExportSubscribers, SubscriberList } from '@/components/SubscriberControls';
import { Empty, ErrorNotice } from '@/components/ui/parts';
import { today } from '@/lib/format';
import { WELCOME_CODE } from '@/lib/site';

export default async function SubscribersPage() {
  const result = await listSubscribers();
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Subscribers" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const list = result.data;
  const monthAgo = Date.parse(today()) - 30 * 86_400_000;
  const recent = list.filter((s) => Date.parse(s.created_at) >= monthAgo).length;

  return (
    <>
      <AdminHeader title="Subscribers" action={list.length > 0 && <ExportSubscribers subscribers={list} />} />
      <div className="grid items-start gap-6 px-5 py-4 md:px-8 xl:grid-cols-[20rem_1fr]">
        <section aria-label="Summary" className="panel p-6">
          <p className="text-slate-500">On your mailing list</p>
          <p className="font-bold tracking-tight text-5xl text-emerald-700">{list.length.toLocaleString('en-IN')}</p>
          <p className="mt-2">{recent === 0 ? 'No one joined' : `${recent} joined`} in the last 30 days</p>
          <p className="mt-5 border-t border-slate-200 pt-4 text-slate-500">
            People join at the bottom of the website&rsquo;s home page and get the code {WELCOME_CODE}. To write to them, export the
            list and use your email service.
          </p>
        </section>
        {list.length === 0 ? (
          <div className="card"><Empty>People who join the mailing list will appear here.</Empty></div>
        ) : (
          <SubscriberList subscribers={list} />
        )}
      </div>
    </>
  );
}
