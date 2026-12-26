'use client';

/** An on/off switch. `about` names the thing it belongs to, for screen readers. */
export function Switch({ on, busy, onClick, label, about }: {
  on: boolean; busy: boolean; onClick: () => void; label: string; about: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={busy}
      onClick={onClick}
      className="group flex min-h-10 items-center gap-2.5 disabled:opacity-60"
    >
      <span className="h-6 w-11 rounded-full bg-slate-300 p-0.5 transition-colors group-aria-checked:bg-emerald-600">
        <span className="block size-5 rounded-full bg-white shadow transition-transform group-aria-checked:translate-x-5" />
      </span>
      {label}<span className="sr-only">: {about}</span>
    </button>
  );
}
