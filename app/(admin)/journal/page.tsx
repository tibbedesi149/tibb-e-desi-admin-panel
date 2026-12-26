import { listPosts } from '@/app/actions/data';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { AddPost, PostCard } from '@/components/PostControls';
import { Empty, ErrorNotice, ListFilter } from '@/components/ui/parts';
import { SITE } from '@/lib/site';

type Props = { searchParams: Promise<{ show?: string; q?: string }> };

export default async function JournalPage({ searchParams }: Props) {
  const { show = '', q = '' } = await searchParams;
  const result = await listPosts();
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Journal" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const all = result.data;
  const lists: Record<string, typeof all> = {
    '': all, published: all.filter((p) => p.is_published), hidden: all.filter((p) => !p.is_published),
  };
  const tab = show in lists ? show : '';
  const term = q.trim().toLowerCase();
  const shown = lists[tab].filter((p) => !term || [p.title, p.tag, p.excerpt].some((t) => t?.toLowerCase().includes(term)));

  return (
    <>
      <AdminHeader title="Journal" subtitle="Changes reach the website within about a minute." action={<AddPost />} />
      <div className="space-y-5 px-5 py-4 md:px-8">
        <ListFilter
          path="/journal"
          q={q}
          placeholder="Find an article"
          name="show"
          value={tab}
          options={[
            { value: '', label: 'All', count: all.length },
            { value: 'published', label: 'On website', count: lists.published.length },
            { value: 'hidden', label: 'Hidden', count: lists.hidden.length },
          ]}
        />
        {shown.length === 0 ? (
          <div className="card">
            <Empty>{q ? 'No articles match this search.' : tab === 'hidden' ? 'Every article is on the website.' : 'No articles here yet.'}</Empty>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => <PostCard key={p.id} post={p} site={SITE} />)}
          </ul>
        )}
      </div>
    </>
  );
}
