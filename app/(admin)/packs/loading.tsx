export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-end justify-between">
        <div className="h-7 w-32 rounded-lg" style={{ background: "#F2F2F7" }} />
        <div className="h-9 w-28 rounded-xl" style={{ background: "#F2F2F7" }} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-40 rounded-2xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
    </div>
  );
}
