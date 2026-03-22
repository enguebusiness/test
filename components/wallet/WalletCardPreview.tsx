"use client";

export interface WalletDesign {
  bgColor: string;
  fgColor: string;
  labelColor: string;
  logoUrl: string | null;
  stripUrl: string | null;
  logoText: string;
  tagline: string | null;
  programName: string | null;
}

// ─── Utilitaires couleur ──────────────────────────────────────────────────────

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.replace("#", "").match(/^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

function luminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

function isDark(hex: string): boolean {
  return luminance(hex) < 0.35;
}

// ─── Apple Wallet Preview ─────────────────────────────────────────────────────

export function AppleWalletPreview({
  design,
  firstName = "PRÉNOM",
  lastName = "NOM",
  visitCount = 3,
  threshold = 10,
}: {
  design: WalletDesign;
  firstName?: string;
  lastName?: string;
  visitCount?: number;
  threshold?: number;
}) {
  const remaining = threshold - (visitCount % threshold);
  const isReward = visitCount > 0 && visitCount % threshold === 0;
  const dark = isDark(design.bgColor);
  const textOpacity = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.45)";
  const textMain = dark ? "#ffffff" : "#111111";

  return (
    <div
      className="relative w-[280px] rounded-[18px] overflow-hidden shadow-2xl shrink-0"
      style={{ background: design.bgColor, color: textMain }}
    >
      {/* Strip image (bannière) */}
      {design.stripUrl ? (
        <div
          className="h-[108px] w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${design.stripUrl})` }}
        />
      ) : (
        <div
          className="h-[108px] w-full"
          style={{
            background: `linear-gradient(135deg, ${design.bgColor}cc, ${design.bgColor})`,
            borderBottom: `0.5px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
          }}
        />
      )}

      {/* Header : logo + nom + crédits */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {design.logoUrl ? (
            <img
              src={design.logoUrl}
              alt="logo"
              className="h-8 w-8 rounded-md object-cover shrink-0"
            />
          ) : (
            <div
              className="h-8 w-8 rounded-md shrink-0 flex items-center justify-center text-xs font-bold"
              style={{ background: dark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)", color: textMain }}
            >
              {design.logoText[0]}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold truncate" style={{ color: textMain }}>
              {design.logoText}
            </p>
            {design.tagline && (
              <p className="text-[9px] truncate" style={{ color: textOpacity }}>
                {design.tagline}
              </p>
            )}
          </div>
        </div>
        <div className="text-right shrink-0 ml-2">
          <p className="text-[8px] uppercase tracking-widest" style={{ color: textOpacity }}>
            Crédits
          </p>
          <p className="text-xl font-black" style={{ color: design.labelColor }}>
            {isReward ? "★" : visitCount}
          </p>
        </div>
      </div>

      {/* Champs principaux */}
      <div className="px-4 py-3 grid grid-cols-2 gap-3" style={{ borderTop: `0.5px solid ${dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)"}` }}>
        <div>
          <p className="text-[8px] uppercase tracking-widest mb-0.5" style={{ color: textOpacity }}>
            {design.programName ?? "Programme"}
          </p>
          <p className="text-[10px] font-semibold" style={{ color: textMain }}>
            {isReward ? "Remise disponible" : `encore ${remaining} visite${remaining > 1 ? "s" : ""}`}
          </p>
        </div>
        <div>
          <p className="text-[8px] uppercase tracking-widest mb-0.5" style={{ color: textOpacity }}>
            Cliente
          </p>
          <p className="text-[10px] font-semibold" style={{ color: textMain }}>
            {firstName}
          </p>
          <p className="text-[9px]" style={{ color: textOpacity }}>{lastName}</p>
        </div>
      </div>

      {/* Barcode */}
      <div className="mx-4 mb-4 mt-1 rounded-lg px-3 py-3 flex flex-col items-center gap-1" style={{ background: "#fff" }}>
        <svg width="220" height="40" viewBox="0 0 220 40">
          {Array.from({ length: 60 }).map((_, i) => (
            <rect
              key={i}
              x={i * 3.5 + 3}
              y={0}
              width={i % 3 === 0 ? 2 : 1}
              height={40}
              fill="#111"
              opacity={i % 7 === 0 ? 0.3 : 1}
            />
          ))}
        </svg>
        <p className="text-[9px] text-gray-500 font-mono tracking-widest">1720129284875</p>
      </div>
    </div>
  );
}

// ─── Google Wallet Preview ────────────────────────────────────────────────────

export function GoogleWalletPreview({
  design,
  firstName = "PRÉNOM",
  lastName = "NOM",
  visitCount = 3,
  threshold = 10,
}: {
  design: WalletDesign;
  firstName?: string;
  lastName?: string;
  visitCount?: number;
  threshold?: number;
}) {
  const remaining = threshold - (visitCount % threshold);
  const isReward = visitCount > 0 && visitCount % threshold === 0;
  const dark = isDark(design.bgColor);
  const textMain = dark ? "#ffffff" : "#111111";
  const textSub = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.45)";

  return (
    <div
      className="w-[280px] rounded-[16px] overflow-hidden shadow-2xl shrink-0"
      style={{ background: design.bgColor }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        {design.logoUrl ? (
          <img src={design.logoUrl} alt="logo" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div
            className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-black"
            style={{ background: dark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.12)", color: textMain }}
          >
            {design.logoText[0]}
          </div>
        )}
        <div className="text-right">
          <p className="text-[10px]" style={{ color: textSub }}>Fidélité</p>
          <p className="text-sm font-bold" style={{ color: textMain }}>{design.logoText}</p>
        </div>
      </div>

      {/* Strip */}
      {design.stripUrl && (
        <div
          className="h-[90px] w-full bg-cover bg-center"
          style={{ backgroundImage: `url(${design.stripUrl})` }}
        />
      )}

      {/* Points */}
      <div className="px-4 py-4" style={{ borderTop: `0.5px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.07)"}` }}>
        <p className="text-[9px] uppercase tracking-widest" style={{ color: textSub }}>Points fidélité</p>
        <p className="text-2xl font-black mt-0.5" style={{ color: design.labelColor }}>
          {isReward ? "REMISE -20%" : `${visitCount} visite${visitCount > 1 ? "s" : ""}`}
        </p>
        <p className="text-[10px] mt-1" style={{ color: textSub }}>
          {isReward ? "Présentez ce pass en boutique" : `Plus que ${remaining} avant votre récompense`}
        </p>
      </div>

      {/* Cliente + QR */}
      <div className="flex items-end justify-between px-4 pb-4">
        <div>
          <p className="text-[9px] uppercase tracking-widest" style={{ color: textSub }}>Cliente</p>
          <p className="text-sm font-semibold" style={{ color: textMain }}>{firstName} {lastName}</p>
        </div>
        <div
          className="h-12 w-12 rounded-lg flex items-center justify-center"
          style={{ background: "#fff" }}
        >
          <svg width="36" height="36" viewBox="0 0 9 9">
            {[
              [0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],
              [6,0],[7,0],[8,0],[6,1],[8,1],[6,2],[7,2],[8,2],
              [0,6],[1,6],[2,6],[0,7],[2,7],[0,8],[1,8],[2,8],
              [4,0],[4,2],[4,4],[0,4],[2,4],[4,6],[4,8],[6,4],[8,4],
              [1,1],[7,1],[1,7],[5,5],[7,7],[3,3],[5,3],[3,5],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width={1} height={1} fill="#111" />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
