export default function Loading() {
  return (
    <div className="space-y-10 animate-pulse">
      <div className="h-7 w-36 rounded-lg" style={{ background: "#F2F2F7" }} />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-xl" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }} />
        <div className="h-24 rounded-xl" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }} />
      </div>
      <div className="h-48 rounded-xl" style={{ background: "#F2F2F7" }} />
      <div className="h-64 rounded-xl" style={{ background: "#F2F2F7" }} />
    </div>
  );
}
