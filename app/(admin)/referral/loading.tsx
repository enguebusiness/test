export default function Loading() {
  return (
    <div className="max-w-lg space-y-10 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-32 rounded-lg" style={{ background: "#F2F2F7" }} />
        <div className="h-4 w-72 rounded" style={{ background: "#F2F2F7" }} />
      </div>
      <div className="h-20 rounded-2xl" style={{ background: "#F2F2F7" }} />
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 rounded-xl" style={{ background: "#F2F2F7" }} />
        ))}
        <div className="h-12 rounded-xl" style={{ background: "#F2F2F7" }} />
      </div>
    </div>
  );
}
