export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="flex items-end justify-between">
        <div>
          <div className="h-7 w-44 rounded-lg" style={{ background: "rgba(229,229,229,0.07)" }} />
          <div className="mt-1.5 h-4 w-28 rounded" style={{ background: "rgba(229,229,229,0.04)" }} />
        </div>
        <div className="h-9 w-36 rounded-xl" style={{ background: "rgba(229,229,229,0.05)" }} />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl" style={{ background: "rgba(229,229,229,0.04)" }} />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="h-56 rounded-2xl lg:col-span-3" style={{ background: "rgba(229,229,229,0.04)" }} />
        <div className="h-56 rounded-2xl lg:col-span-2" style={{ background: "rgba(229,229,229,0.04)" }} />
      </div>
      <div className="h-36 rounded-2xl" style={{ background: "rgba(229,229,229,0.04)" }} />
      <div className="h-48 rounded-2xl" style={{ background: "rgba(229,229,229,0.04)" }} />
    </div>
  );
}
