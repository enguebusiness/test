export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-end justify-between">
        <div className="h-7 w-24 rounded-lg" style={{ background: "#F2F2F7" }} />
        <div className="h-9 w-32 rounded-xl" style={{ background: "#F2F2F7" }} />
      </div>
      {/* Week strip */}
      <div className="flex gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex-1 h-16 rounded-2xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
      {/* Appointment cards */}
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
    </div>
  );
}
