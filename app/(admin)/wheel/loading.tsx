export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-32 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-80 rounded-2xl" style={{ background: "#F2F2F7" }} />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-2xl" style={{ background: "#F2F2F7" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
