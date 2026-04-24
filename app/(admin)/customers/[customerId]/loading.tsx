export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-full shrink-0" style={{ background: "#F2F2F7" }} />
        <div className="space-y-2 flex-1">
          <div className="h-6 w-36 rounded-lg" style={{ background: "#F2F2F7" }} />
          <div className="h-4 w-52 rounded" style={{ background: "#F2F2F7" }} />
        </div>
      </div>
      {/* Key signals */}
      <div className="h-24 rounded-2xl" style={{ background: "#F2F2F7" }} />
      {/* Cards grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-48 rounded-2xl" style={{ background: "#F2F2F7" }} />
        <div className="h-48 rounded-2xl" style={{ background: "#F2F2F7" }} />
      </div>
      {/* Pets */}
      <div className="h-64 rounded-2xl" style={{ background: "#F2F2F7" }} />
      {/* Timeline */}
      <div className="h-48 rounded-2xl" style={{ background: "#F2F2F7" }} />
    </div>
  );
}
