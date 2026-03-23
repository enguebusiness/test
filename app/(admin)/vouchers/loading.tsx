export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-40 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="rounded-2xl overflow-hidden" style={{ background: "#F2F2F7" }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between px-4 py-4"
            style={{ borderTop: i > 0 ? "1px solid #E5E5EA" : undefined }}
          >
            <div className="space-y-2">
              <div className="h-4 w-24 rounded" style={{ background: "#E5E5EA" }} />
              <div className="h-3 w-36 rounded" style={{ background: "#E5E5EA" }} />
            </div>
            <div className="h-6 w-16 rounded-full" style={{ background: "#E5E5EA" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
