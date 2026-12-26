'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Mount it to open it. The browser keeps focus inside and closes it on Escape. */
export function Dialog({ title, onClose, wide, children }: {
  title: string; onClose: () => void; wide?: boolean; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      className={`m-auto max-h-[92dvh] w-[calc(100%-2rem)] ${wide ? 'max-w-5xl' : 'max-w-2xl'} overflow-y-auto rounded-2xl border border-slate-200 bg-surface p-6 text-slate-900 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm`}
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-bold tracking-tight text-2xl">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="grid size-10 place-items-center text-slate-500 hover:text-slate-900">
          <X className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
