export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-40 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl p-5" style={{ background: "#F2F2F7" }}>
            <div className="h-10 w-10 rounded-xl shrink-0" style={{ background: "#E5E5EA" }} />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 rounded" style={{ background: "#E5E5EA" }} />
              <div className="h-3 w-64 rounded" style={{ background: "#E5E5EA" }} />
            </div>
            <div className="h-7 w-12 rounded-xl shrink-0" style={{ background: "#E5E5EA" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
