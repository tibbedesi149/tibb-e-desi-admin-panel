import { listMessages } from '@/app/actions/data';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { MessageCard } from '@/components/MessageCard';
import { Empty, ErrorNotice, ListFilter } from '@/components/ui/parts';

type Props = { searchParams: Promise<{ show?: string; q?: string }> };

const EMPTY: Record<string, string> = {
  '': 'Everyone has been answered. New messages from the website will appear here.',
  answered: 'Messages you have answered will appear here.',
  all: 'Messages from the website will appear here.',
};

export default async function MessagesPage({ searchParams }: Props) {
  const { show = '', q = '' } = await searchParams;
  const tab = show in EMPTY ? show : '';
  const result = await listMessages();
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Messages" />
        <ErrorNotice message={result.error} />
      </>
    );
  }

  const all = result.data;
  const answered = all.filter((m) => m.status === 'replied');
  // The person who has waited longest comes first.
  const waiting = all.filter((m) => m.status !== 'replied').reverse();
  const term = q.trim().toLowerCase();
  const shown = (tab === 'all' ? all : tab === 'answered' ? answered : waiting).filter(
    (m) => !term || [m.name, m.phone, m.email, m.message].some((t) => t?.toLowerCase().includes(term)),
  );

  return (
    <>
      <AdminHeader title="Messages" />
      <div className="space-y-5 px-5 py-4 md:px-8">
        <ListFilter
          path="/inquiries"
          q={q}
          placeholder="Find by name, phone or words"
          name="show"
          value={tab}
          options={[
            { value: '', label: 'To answer', count: waiting.length, alert: true },
            { value: 'answered', label: 'Answered', count: answered.length },
            { value: 'all', label: 'All', count: all.length },
          ]}
        />
        {shown.length === 0 ? (
          <div className="card"><Empty>{q ? 'No messages match this search.' : EMPTY[tab]}</Empty></div>
        ) : (
          <div className="grid items-start gap-5 xl:grid-cols-2">
            {shown.map((m) => <MessageCard key={m.id} message={m} />)}
          </div>
        )}
      </div>
    </>
  );
}
