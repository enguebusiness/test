export default function Loading() {
  return (
    <div className="space-y-10 animate-pulse">
      <div className="h-7 w-32 rounded-lg" style={{ background: "#F2F2F7" }} />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-3">
          <div className="h-3 w-28 rounded" style={{ background: "#F2F2F7" }} />
          <div className="h-40 rounded-xl" style={{ background: "#F2F2F7" }} />
        </div>
      ))}
    </div>
  );
}
