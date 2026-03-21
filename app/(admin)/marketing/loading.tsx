export default function Loading() {
  return (
    <div className="space-y-10 animate-pulse">
      <div className="h-7 w-36 rounded-lg" style={{ background: "rgba(229,229,229,0.07)" }} />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-xl" style={{ background: "rgba(229,179,0,0.04)", border: "0.5px solid rgba(229,179,0,0.1)" }} />
        <div className="h-24 rounded-xl" style={{ background: "rgba(229,179,0,0.04)", border: "0.5px solid rgba(229,179,0,0.1)" }} />
      </div>
      <div className="h-48 rounded-xl" style={{ background: "rgba(229,229,229,0.03)" }} />
      <div className="h-64 rounded-xl" style={{ background: "rgba(229,229,229,0.03)" }} />
    </div>
  );
}
