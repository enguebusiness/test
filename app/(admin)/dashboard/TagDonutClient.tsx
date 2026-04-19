"use client";

import { useState } from "react";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { ArrowRight, Loader2, X, Megaphone } from "lucide-react";
import Link from "next/link";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93",
  textQ: "#6E6E73", accent: "#5865F2", accentLight: "#EEF0FF",
  border: "#E5E5EA", bg: "#F2F2F7", surface: "#FFFFFF",
};
const PALETTE = ["#5865F2", "#34C759", "#FF9500", "#FF375F", "#AF52DE", "#00C7BE", "#FFD60A", "#30B0C7", "#FF6B6B", "#32ADE6"];

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
}

export function TagDonutClient({ tags }: { tags: [string, number][] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);

  if (tags.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 gap-2">
        <p className="text-sm" style={{ color: T.textTer }}>Aucun tag ce mois-ci</p>
      </div>
    );
  }

  const total = tags.reduce((s, [, n]) => s + n, 0) || 1;
  const r = 40; const cx = 56; const cy = 56;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const segments = tags.map(([label, count], i) => {
    const pct = count / total;
    const dashLen = pct * circumference;
    const seg = { label, count, pct, dashLen, offset, color: PALETTE[i % PALETTE.length] };
    offset += dashLen;
    return seg;
  });

  const handleSelect = async (tag: string) => {
    if (selected === tag) {
      setSelected(null);
      setCustomers([]);
      return;
    }
    setSelected(tag);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/customers-by-tag?tag=${encodeURIComponent(tag)}`);
      const data = await res.json();
      setCustomers(data.customers ?? []);
    } catch { setCustomers([]); }
    setLoading(false);
  };

  const selectedColor = selected ? PALETTE[tags.findIndex(([l]) => l === selected) % PALETTE.length] : null;

  return (
    <div>
      {/* Donut + légende */}
      <div className="flex items-center gap-5">
        <div className="relative shrink-0">
          <svg viewBox="0 0 112 112" width={100} height={100}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={T.bg} strokeWidth={12} />
            {segments.map((seg, i) => (
              <circle
                key={i} cx={cx} cy={cy} r={r} fill="none"
                stroke={seg.color}
                strokeWidth={selected === seg.label ? 16 : 12}
                strokeLinecap="round"
                strokeDasharray={`${seg.dashLen - 1} ${circumference - seg.dashLen + 1}`}
                strokeDashoffset={circumference / 4 - seg.offset}
                style={{ cursor: "pointer", transition: "stroke-width 0.15s", opacity: selected && selected !== seg.label ? 0.35 : 1 }}
                onClick={() => handleSelect(seg.label)}
              />
            ))}
            <circle cx={cx} cy={cy} r={28} fill={T.surface} />
            <text x={cx} y={cy - 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={T.text}>{total}</text>
            <text x={cx} y={cy + 8} textAnchor="middle" fontSize="7" fill={T.textTer}>tags</text>
          </svg>
        </div>

        <div className="flex flex-col gap-2 min-w-0 flex-1">
          {segments.map((seg, i) => (
            <button
              key={i}
              onClick={() => handleSelect(seg.label)}
              className="flex items-center gap-2 min-w-0 rounded-lg px-2 py-0.5 text-left transition-all"
              style={{
                background: selected === seg.label ? `${seg.color}12` : "transparent",
                opacity: selected && selected !== seg.label ? 0.5 : 1,
              }}
            >
              <div className="h-2 w-2 shrink-0 rounded-full" style={{ background: seg.color }} />
              <span className="truncate text-xs flex-1" style={{ color: T.textSec }}>{seg.label}</span>
              <span className="shrink-0 text-xs font-bold tabular-nums" style={{ color: seg.color }}>
                {Math.round(seg.pct * 100)}%
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Panel clients */}
      {selected && (
        <div className="mt-4 rounded-2xl overflow-hidden" style={{ border: `1px solid ${selectedColor}30`, background: `${selectedColor}08` }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${selectedColor}20` }}>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full" style={{ background: selectedColor! }} />
              <p className="text-xs font-bold" style={{ color: T.text }}>
                {selected}
                {!loading && <span className="ml-1.5 font-normal" style={{ color: T.textTer }}>{customers.length} client{customers.length > 1 ? "s" : ""}</span>}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/admin/campagnes?tag=${encodeURIComponent(selected)}`}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all"
                style={{ background: selectedColor!, color: "#fff" }}
              >
                <Megaphone className="h-3 w-3" />
                Leur écrire
              </Link>
              <button
                onClick={() => { setSelected(null); setCustomers([]); }}
                className="flex h-6 w-6 items-center justify-center rounded-full"
                style={{ background: T.bg }}
              >
                <X className="h-3 w-3" style={{ color: T.textTer }} />
              </button>
            </div>
          </div>

          {/* Liste clients */}
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin" style={{ color: selectedColor! }} />
            </div>
          ) : customers.length === 0 ? (
            <p className="px-4 py-4 text-xs" style={{ color: T.textTer }}>Aucun client trouvé pour ce mois-ci.</p>
          ) : (
            <div className="max-h-60 overflow-y-auto divide-y" style={{ ["--tw-divide-opacity" as string]: 1 }}>
              {customers.map((c) => (
                <Link
                  key={c.id}
                  href={`/admin/customers/${c.id}`}
                  className="flex items-center gap-3 px-4 py-2.5 transition-all hover:bg-white/50 active:scale-[0.98]"
                >
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                    style={{ background: `${selectedColor}20`, color: selectedColor! }}
                  >
                    {customerInitial(c)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold" style={{ color: T.text }}>{formatCustomerName(c)}</p>
                    <p className="text-[10px]" style={{ color: T.textTer }}>{c.visit_count} visite{c.visit_count > 1 ? "s" : ""}</p>
                  </div>
                  <ArrowRight className="h-3 w-3 shrink-0" style={{ color: T.textTer }} />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
