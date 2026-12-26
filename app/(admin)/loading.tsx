/** Shown at once while a page's data is on its way. */
export default function Loading() {
  return (
    <div role="status" className="space-y-6 px-5 pt-6 md:px-8 md:pt-8">
      <span className="sr-only">Loading</span>
      <div className="skeleton h-9 w-52" />
      <div className="skeleton h-12 max-w-xl" />
      <div className="card divide-y divide-slate-200">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-5">
            <div className="skeleton size-12 !rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-2/5" />
              <div className="skeleton h-4 w-1/4" />
            </div>
            <div className="skeleton h-6 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
