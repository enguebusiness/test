export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-56 rounded-lg" style={{ background: "rgba(229,229,229,0.07)" }} />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-2xl p-5 space-y-3" style={{ background: "rgba(229,229,229,0.03)", border: "0.5px solid rgba(229,229,229,0.07)" }}>
          <div className="flex items-center justify-between">
            <div className="h-4 w-40 rounded" style={{ background: "rgba(229,229,229,0.07)" }} />
            <div className="h-5 w-20 rounded-full" style={{ background: "rgba(229,229,229,0.05)" }} />
          </div>
          <div className="h-3 w-32 rounded" style={{ background: "rgba(229,229,229,0.04)" }} />
          <div className="flex gap-2 pt-1">
            <div className="h-9 w-28 rounded-xl" style={{ background: "rgba(229,229,229,0.05)" }} />
            <div className="h-9 w-24 rounded-xl" style={{ background: "rgba(229,229,229,0.04)" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
