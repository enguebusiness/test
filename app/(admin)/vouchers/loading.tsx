export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-40 rounded-lg" style={{ background: "rgba(229,229,229,0.07)" }} />
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(229,229,229,0.03)" }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between px-4 py-4"
            style={{ borderTop: i > 0 ? "0.5px solid rgba(229,229,229,0.06)" : undefined }}
          >
            <div className="space-y-2">
              <div className="h-4 w-24 rounded" style={{ background: "rgba(229,229,229,0.07)" }} />
              <div className="h-3 w-36 rounded" style={{ background: "rgba(229,229,229,0.04)" }} />
            </div>
            <div className="h-6 w-16 rounded-full" style={{ background: "rgba(229,229,229,0.05)" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
