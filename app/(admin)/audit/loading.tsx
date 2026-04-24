export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-44 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="flex gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 flex-1 rounded-xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
      <div className="rounded-2xl overflow-hidden" style={{ background: "#F2F2F7" }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 px-4 py-3"
            style={{ borderTop: i > 0 ? "1px solid #E5E5EA" : undefined }}
          >
            <div className="h-2 w-2 rounded-full shrink-0" style={{ background: "#E5E5EA" }} />
            <div className="h-3 w-32 rounded" style={{ background: "#E5E5EA" }} />
            <div className="h-3 w-20 rounded" style={{ background: "#E5E5EA" }} />
            <div className="ml-auto h-3 w-24 rounded" style={{ background: "#E5E5EA" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
