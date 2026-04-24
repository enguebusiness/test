"use client";

import { useState, useRef } from "react";

interface Prize {
  label: string;
  description?: string;
  weight: number;
  color: string;
}

interface SpinWheelProps {
  token: string;
  prizes: Prize[];
  shopName: string;
  customerFirstName: string;
}

export function SpinWheel({ token, prizes, shopName, customerFirstName }: SpinWheelProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [won, setWon] = useState<{ label: string; description?: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rotationRef = useRef(0);

  const cx = 150, cy = 150, r = 138;
  const totalWeight = prizes.reduce((s, p) => s + (p.weight || 1), 0);

  // Build SVG segments
  const segments: Array<{ d: string; color: string; label: string; textX: number; textY: number; textAngle: number }> = [];
  let startAngle = -90;

  for (const prize of prizes) {
    const weight = prize.weight || 1;
    const angle = (weight / totalWeight) * 360;
    const endAngle = startAngle + angle;
    const midAngle = startAngle + angle / 2;

    const toRad = (a: number) => (a * Math.PI) / 180;
    const x1 = cx + r * Math.cos(toRad(startAngle));
    const y1 = cy + r * Math.sin(toRad(startAngle));
    const x2 = cx + r * Math.cos(toRad(endAngle));
    const y2 = cy + r * Math.sin(toRad(endAngle));
    const largeArc = angle > 180 ? 1 : 0;

    // Text position: 70% of radius
    const tr = r * 0.65;
    const textX = cx + tr * Math.cos(toRad(midAngle));
    const textY = cy + tr * Math.sin(toRad(midAngle));

    segments.push({
      d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`,
      color: prize.color || "#E5E5EA",
      label: prize.label,
      textX,
      textY,
      textAngle: midAngle,
    });

    startAngle = endAngle;
  }

  const handleSpin = async () => {
    if (spinning) return;
    setSpinning(true);
    setError(null);

    try {
      const res = await fetch(`/api/wheel/spin/${token}`, { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Erreur");
        setSpinning(false);
        return;
      }

      const { prizeIndex, prizeLabel, prizeDescription } = data as {
        prizeIndex: number;
        prizeLabel: string;
        prizeDescription?: string | null;
      };

      // Compute the mid angle of the winning segment from the top (clockwise)
      let cumWeight = 0;
      for (let i = 0; i < prizeIndex; i++) cumWeight += prizes[i].weight || 1;
      const winWeight = prizes[prizeIndex].weight || 1;
      const midAngleDeg = ((cumWeight + winWeight / 2) / totalWeight) * 360;

      // Rotate so that the winning segment comes under the arrow (at top)
      const targetRotation = rotationRef.current + 5 * 360 + (360 - midAngleDeg) % 360;
      rotationRef.current = targetRotation;
      setRotation(targetRotation);

      // Show prize after animation
      setTimeout(() => {
        setWon({ label: prizeLabel, description: prizeDescription });
        setSpinning(false);
      }, 4200);
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      setSpinning(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Greeting */}
      {customerFirstName && (
        <p className="text-center text-base font-medium" style={{ color: "#48484A" }}>
          Bonjour <strong style={{ color: "#1C1C1E" }}>{customerFirstName}</strong> 👋
        </p>
      )}

      {/* Wheel */}
      <div className="relative">
        {/* Arrow */}
        <div className="absolute left-1/2 -top-3 -translate-x-1/2 z-10 text-2xl drop-shadow">▼</div>

        {/* Spinning SVG */}
        <div
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? "transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)" : "none",
            willChange: "transform",
          }}
        >
          <svg width={300} height={300} viewBox="0 0 300 300">
            {/* Drop shadow filter */}
            <defs>
              <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
                <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.12" />
              </filter>
            </defs>
            <g filter="url(#shadow)">
              {segments.map((seg, i) => (
                <g key={i}>
                  <path d={seg.d} fill={seg.color} stroke="#FFFFFF" strokeWidth={2} />
                  {/* Label — only show if segment is large enough */}
                  {(prizes[i].weight / totalWeight) * 360 > 20 && (
                    <text
                      x={seg.textX}
                      y={seg.textY}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${seg.textAngle + 90}, ${seg.textX}, ${seg.textY})`}
                      fontSize="10"
                      fontWeight="700"
                      fill="#FFFFFF"
                      style={{ textShadow: "0 1px 2px rgba(0,0,0,0.3)" }}
                    >
                      {seg.label.length > 14 ? seg.label.slice(0, 13) + "…" : seg.label}
                    </text>
                  )}
                </g>
              ))}
            </g>
            {/* Hub */}
            <circle cx={cx} cy={cy} r={22} fill="#FFFFFF" stroke="#E5E5EA" strokeWidth={3} />
            <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize="16">🎡</text>
          </svg>
        </div>
      </div>

      {/* Spin button */}
      {!won && (
        <button
          onClick={handleSpin}
          disabled={spinning}
          className="rounded-2xl px-8 py-4 text-base font-black text-white shadow-lg transition-all active:scale-95 disabled:opacity-70"
          style={{
            background: spinning
              ? "#AEAEB2"
              : "linear-gradient(135deg, #5865F2, #7C84F5)",
          }}
        >
          {spinning ? "La roue tourne…" : "🎰 Tourner la roue !"}
        </button>
      )}

      {error && (
        <p className="rounded-xl px-4 py-3 text-sm font-medium"
          style={{ background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA" }}>
          {error}
        </p>
      )}

      {/* Prize reveal */}
      {won && (() => {
        const expiryDate = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
        return (
          <div className="w-full rounded-3xl p-6 text-center space-y-3"
            style={{ background: "linear-gradient(135deg, #EEF0FF, #F0FDF4)", border: "2px solid #C7CCFF" }}>
            <div className="text-4xl">🎉</div>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
              Vous gagnez
            </p>
            <p className="text-2xl font-black leading-tight" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
              {won.label}
            </p>
            {won.description && (
              <p className="text-sm" style={{ color: "#48484A" }}>{won.description}</p>
            )}
            <div className="pt-2 border-t space-y-1" style={{ borderColor: "#E5E5EA" }}>
              <p className="text-xs" style={{ color: "#8E8E93" }}>
                Présentez cet écran en boutique pour récupérer votre gain.
              </p>
              <p className="text-xs font-semibold" style={{ color: "#DC2626" }}>
                Valable jusqu'au {expiryDate}
              </p>
              {shopName && (
                <p className="text-xs font-semibold" style={{ color: "#5865F2" }}>
                  {shopName}
                </p>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
