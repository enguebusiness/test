export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-end justify-between">
        <div className="h-7 w-44 rounded-lg" style={{ background: "#F2F2F7" }} />
        <div className="h-9 w-36 rounded-xl" style={{ background: "#F2F2F7" }} />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl p-4" style={{ background: "#F2F2F7" }}>
            <div className="h-10 w-10 rounded-full shrink-0" style={{ background: "#E5E5EA" }} />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 rounded" style={{ background: "#E5E5EA" }} />
              <div className="h-3 w-56 rounded" style={{ background: "#E5E5EA" }} />
            </div>
            <div className="h-8 w-20 rounded-xl shrink-0" style={{ background: "#E5E5EA" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
