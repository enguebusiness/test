export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-36 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-48 rounded-2xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
      <div className="h-64 rounded-2xl" style={{ background: "#F2F2F7" }} />
    </div>
  );
}
