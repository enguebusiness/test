export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-end justify-between">
        <div className="h-7 w-28 rounded-lg" style={{ background: "#F2F2F7" }} />
        <div className="h-9 w-36 rounded-xl" style={{ background: "#F2F2F7" }} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl overflow-hidden" style={{ background: "#F2F2F7" }}>
            <div className="h-40" style={{ background: "#E5E5EA" }} />
            <div className="p-4 space-y-2">
              <div className="h-4 w-3/4 rounded" style={{ background: "#E5E5EA" }} />
              <div className="h-3 w-1/2 rounded" style={{ background: "#E5E5EA" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
