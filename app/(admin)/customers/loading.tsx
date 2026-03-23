export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-32 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="h-12 rounded-2xl" style={{ background: "#F2F2F7" }} />
      <div className="rounded-2xl overflow-hidden" style={{ background: "#F2F2F7" }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 px-4 py-4"
            style={{ borderTop: i > 0 ? "1px solid #E5E5EA" : undefined }}
          >
            <div className="h-10 w-10 rounded-full shrink-0" style={{ background: "#E5E5EA" }} />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-36 rounded" style={{ background: "#E5E5EA" }} />
              <div className="h-3 w-48 rounded" style={{ background: "#E5E5EA" }} />
            </div>
            <div className="h-4 w-12 rounded" style={{ background: "#E5E5EA" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
