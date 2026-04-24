"use client";
import React, { useState, useCallback } from "react";

interface RsvpEntry {
  customer_id: string;
  first_name: string;
  last_name: string;
  response: "yes" | "no" | null;
}

interface Props {
  campaignId: string;
  yesCount: number;
  noCount: number;
  noAnswerCount: number;
  T: Record<string, string>;
}

type Filter = "yes" | "no" | null;

export function RsvpDetailModal({ campaignId, yesCount, noCount, noAnswerCount, T }: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("yes");
  const [data, setData] = useState<RsvpEntry[] | null>(null);
  const [loading, setLoading] = useState(false);

  const openWith = useCallback(async (f: Filter) => {
    setFilter(f);
    setOpen(true);
    if (data) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/event-rsvp?campaignId=${campaignId}`);
      const json = await res.json() as RsvpEntry[];
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [campaignId, data]);

  const filtered = data?.filter(r =>
    filter === "yes" ? r.response === "yes"
    : filter === "no" ? r.response === "no"
    : r.response === null
  ) ?? [];

  const fullName = (r: RsvpEntry) =>
    [r.first_name, r.last_name].filter(Boolean).join(" ") || "Client inconnu";

  return (
    <>
      {/* Stat boxes cliquables */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => openWith("yes")}
          className="rounded-xl px-2 py-2 text-center w-full transition-opacity hover:opacity-80"
          style={{ background: "#D1FAE5", border: "1px solid #BBF7D0" }}
        >
          <p className="text-lg font-black" style={{ color: "#15803D" }}>👍 {yesCount}</p>
          <p className="text-[10px] font-semibold mt-0.5" style={{ color: "#16A34A" }}>présents</p>
        </button>
        <button
          onClick={() => openWith("no")}
          className="rounded-xl px-2 py-2 text-center w-full transition-opacity hover:opacity-80"
          style={{ background: "#FEE2E2", border: "1px solid #FECACA" }}
        >
          <p className="text-lg font-black" style={{ color: "#DC2626" }}>👎 {noCount}</p>
          <p className="text-[10px] font-semibold mt-0.5" style={{ color: "#EF4444" }}>absents</p>
        </button>
        <button
          onClick={() => openWith(null)}
          className="rounded-xl px-2 py-2 text-center w-full transition-opacity hover:opacity-80"
          style={{ background: T.bg, border: `1px solid ${T.border}` }}
        >
          <p className="text-lg font-black" style={{ color: T.textTer }}>? {noAnswerCount}</p>
          <p className="text-[10px] font-semibold mt-0.5" style={{ color: T.textTer }}>sans réponse</p>
        </button>
      </div>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.4)" }}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden"
            style={{ background: "#FFFFFF", maxHeight: "70vh", display: "flex", flexDirection: "column" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header + onglets */}
            <div className="px-5 pt-5 pb-3" style={{ borderBottom: "1px solid #F2F2F7" }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Liste des invités</p>
                <button onClick={() => setOpen(false)} style={{ color: "#AEAEB2", fontSize: 20, lineHeight: 1 }}>×</button>
              </div>
              <div className="flex gap-2">
                {(["yes", "no", null] as Filter[]).map(f => (
                  <button
                    key={String(f)}
                    onClick={() => setFilter(f)}
                    className="flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors"
                    style={filter === f
                      ? { background: f === "yes" ? "#D1FAE5" : f === "no" ? "#FEE2E2" : "#F2F2F7", color: f === "yes" ? "#15803D" : f === "no" ? "#DC2626" : "#48484A" }
                      : { background: "#F9F9FB", color: "#AEAEB2" }
                    }
                  >
                    {f === "yes" ? `👍 ${yesCount}` : f === "no" ? `👎 ${noCount}` : `? ${noAnswerCount}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Liste */}
            <div className="overflow-y-auto flex-1 px-5 py-3">
              {loading ? (
                <p className="text-xs text-center py-6" style={{ color: "#AEAEB2" }}>Chargement…</p>
              ) : filtered.length === 0 ? (
                <p className="text-xs text-center py-6" style={{ color: "#AEAEB2" }}>Aucun invité dans cette catégorie</p>
              ) : (
                <ul className="space-y-2">
                  {filtered.map(r => (
                    <li key={r.customer_id} className="flex items-center gap-3">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ background: filter === "yes" ? "#16A34A" : filter === "no" ? "#DC2626" : "#AEAEB2" }}
                      >
                        {(r.first_name?.[0] ?? r.last_name?.[0] ?? "?").toUpperCase()}
                      </div>
                      <p className="text-sm font-medium" style={{ color: "#1C1C1E" }}>{fullName(r)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
