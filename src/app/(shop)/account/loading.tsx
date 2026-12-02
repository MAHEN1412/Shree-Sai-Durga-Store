/** Shown instantly when the page is opened, while it loads. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse space-y-3">
      <div className="h-7 w-40 rounded-lg bg-stone-200" />
      <div className="h-24 rounded-2xl bg-stone-200" />
      <div className="h-24 rounded-2xl bg-stone-200" />
      <div className="h-24 rounded-2xl bg-stone-200" />
    </div>
  );
}
