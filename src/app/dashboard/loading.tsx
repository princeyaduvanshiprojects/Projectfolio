export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading dashboard view">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-bg-card" />
          <div className="h-4 w-72 rounded bg-bg-card/80" />
        </div>
        <div className="h-9 w-36 rounded-lg bg-bg-card" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-xl border border-border-subtle bg-bg-card p-4"
          />
        ))}
      </div>

      <div className="h-64 rounded-xl border border-border-subtle bg-bg-card" />
    </div>
  );
}
