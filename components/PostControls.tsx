'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { createPost, deletePost, setPostPublished, updatePost } from '@/app/actions/data';
import { ImageField } from '@/components/ImageField';
import { ActionError } from '@/components/ui/ActionError';
import { Dialog } from '@/components/ui/Dialog';
import { Photo } from '@/components/ui/Photo';
import { Switch } from '@/components/ui/Switch';
import { formatDate, slugify } from '@/lib/format';
import type { JournalPost } from '@/lib/types';
import { useAction } from '@/lib/use-action';

function PostForm({ post: p, onClose }: { post?: JournalPost; onClose: () => void }) {
  const { run, busy, error } = useAction();
  const [image, setImage] = useState(p?.image ?? '');

  return (
    <Dialog title={p ? 'Edit article' : 'New article'} onClose={onClose} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          const values: Partial<JournalPost> = {
            title: f.title.trim(), tag: f.tag.trim(), excerpt: f.excerpt.trim(), content: f.content.trim(),
            image, is_published: f.is_published === 'on',
            // The address of an article stays the same, so shared links keep working.
            slug: p?.slug ?? slugify(f.title),
            published_date: p?.published_date ?? formatDate(new Date().toISOString()),
          };
          run(() => (p ? updatePost(p.id, values) : createPost(values)), onClose);
        }}
        className="space-y-5"
      >
        <div className="grid gap-6 md:grid-cols-[1fr_17rem]">
          <div className="space-y-5">
            <div>
              <label htmlFor="j-title" className="label">Title</label>
              <input id="j-title" name="title" required maxLength={160} defaultValue={p?.title} className="field text-lg font-semibold" />
            </div>
            <div>
              <label htmlFor="j-content" className="label">Article</label>
              <textarea id="j-content" name="content" required rows={15} defaultValue={p?.content ?? ''} className="field leading-relaxed" />
              <p className="mt-1 text-sm text-slate-500">Leave an empty line between paragraphs.</p>
            </div>
          </div>
          <div className="space-y-5">
            <ImageField value={image} onChange={setImage} />
            <div>
              <label htmlFor="j-tag" className="label">Topic</label>
              <input id="j-tag" name="tag" required maxLength={40} defaultValue={p?.tag} placeholder="Liver Health" className="field" />
            </div>
            <div>
              <label htmlFor="j-excerpt" className="label">Short summary</label>
              <textarea id="j-excerpt" name="excerpt" rows={5} maxLength={300} defaultValue={p?.excerpt ?? ''} className="field" />
              <p className="mt-1 text-sm text-slate-500">Shown in the list of articles.</p>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_published" defaultChecked={p?.is_published ?? true} className="size-5 accent-emerald-600" />
              Show on the website
            </label>
          </div>
        </div>
        <ActionError message={error} />
        <div className="flex flex-wrap justify-between gap-3">
          <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save article'}</button>
          {p && (
            <button
              type="button"
              disabled={busy}
              onClick={() => confirm('Delete this article? This cannot be undone.') && run(() => deletePost(p.id), onClose)}
              className="btn-danger"
            >
              Delete article
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

export function AddPost() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-primary"><Plus className="size-4" /> New article</button>
      {open && <PostForm onClose={() => setOpen(false)} />}
    </>
  );
}

export function PostCard({ post: p, site }: { post: JournalPost; site: string | null }) {
  const { run, busy, error } = useAction();
  const [editing, setEditing] = useState(false);

  return (
    <li className="card flex flex-col overflow-hidden">
      <button type="button" onClick={() => setEditing(true)} className="group flex flex-1 flex-col text-left">
        <span className={`relative block aspect-[16/9] w-full overflow-hidden ${p.image ? 'bg-emerald-100' : 'bg-velvet'} ${p.is_published ? '' : 'opacity-50 grayscale'}`}>
          {p.image ? (
             
            <Photo src={p.image} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 90vw" />
          ) : (
            <span className="grid size-full place-items-center text-white">Add a photo</span>
          )}
        </span>
        <span className="block p-5 pb-3">
          <span className="block text-slate-500">{[p.tag, p.published_date].filter(Boolean).join(', ')}</span>
          <span className="mt-1 block text-lg font-bold leading-snug group-hover:underline">{p.title}</span>
          <span className="mt-1.5 line-clamp-2 text-slate-600">{p.excerpt}</span>
        </span>
      </button>
      <div className="mx-5 flex flex-wrap items-center justify-between gap-x-4 border-t border-slate-200 py-3">
        <Switch on={p.is_published} busy={busy} label="On website" about={p.title} onClick={() => run(() => setPostPublished(p.id, !p.is_published))} />
        <span className="flex gap-4">
          {site && p.is_published && (
            <a href={`${site}/journal/${p.slug}`} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-10 items-center">
              View<span className="sr-only"> {p.title} on the website</span>
            </a>
          )}
          <button type="button" onClick={() => setEditing(true)} className="link min-h-10">Edit<span className="sr-only"> {p.title}</span></button>
        </span>
      </div>
      <div className="px-5 pb-3 empty:hidden"><ActionError message={error} /></div>
      {editing && <PostForm post={p} onClose={() => setEditing(false)} />}
    </li>
  );
}
