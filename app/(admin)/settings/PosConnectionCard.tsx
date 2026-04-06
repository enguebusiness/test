"use client";

import { useState, useRef } from "react";
import { Check, Upload } from "lucide-react";

interface PosConnection {
  provider: string;
  active: boolean;
  merchant_id: string | null;
  last_synced_at: string | null;
}

interface ProviderRow {
  key: string;
  label: string;
  initial: string;
  connectHref: string;
}

const PROVIDERS: ProviderRow[] = [
  { key: "sumup",  label: "SumUp",  initial: "S", connectHref: "/api/admin/pos/sumup"   },
  { key: "zettle", label: "Zettle", initial: "Z", connectHref: "/api/admin/pos/zettle"  },
  { key: "square", label: "Square", initial: "Q", connectHref: "/api/admin/pos/square"  },
];

export function PosConnectionCard({
  connections,
}: {
  connections: Record<string, PosConnection | null>;
}) {
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [csvUploading, setCsvUploading]   = useState(false);
  const [csvResult, setCsvResult]         = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const disconnect = async (provider: string) => {
    setDisconnecting(provider);
    await fetch("/api/admin/pos/disconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider }),
    });
    window.location.reload();
  };

  const uploadCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvUploading(true);
    setCsvResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/pos/import-csv", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setCsvResult(`${data.inserted} transaction${data.inserted > 1 ? "s" : ""} importée${data.inserted > 1 ? "s" : ""}`);
      } else {
        setCsvResult(data.error ?? "Erreur");
      }
    } finally {
      setCsvUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-3">
      {PROVIDERS.map(({ key, label, initial, connectHref }) => {
        const conn = connections[key] ?? null;
        const connected = conn?.active ?? false;

        return (
          <div
            key={key}
            className="flex items-center justify-between rounded-2xl px-4 py-3"
            style={{ background: "#FFFFFF", border: `1px solid ${connected ? "#BBF7D0" : "#E5E5EA"}` }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                style={{ background: connected ? "#E8F8EE" : "#F2F2F7", color: connected ? "#15803D" : "#8E8E93" }}
              >
                {connected ? <Check className="h-4 w-4" /> : initial}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: "#1C1C1E" }}>{label}</p>
                <p className="text-[11px] truncate" style={{ color: "#8E8E93" }}>
                  {connected
                    ? `Connecté${conn?.merchant_id ? ` · ${conn.merchant_id}` : ""}`
                    : "Non connecté"}
                </p>
              </div>
            </div>
            {connected ? (
              <button
                onClick={() => disconnect(key)}
                disabled={disconnecting === key}
                className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold disabled:opacity-50"
                style={{ background: "#FFF5F5", color: "#DC2626" }}
              >
                {disconnecting === key ? "…" : "Déconnecter"}
              </button>
            ) : (
              <a
                href={connectHref}
                className="shrink-0 rounded-xl px-4 py-1.5 text-[12px] font-semibold"
                style={{ background: "#5865F2", color: "#FFFFFF" }}
              >
                Connecter
              </a>
            )}
          </div>
        );
      })}

      {/* CSV import */}
      <div
        className="rounded-2xl px-4 py-3"
        style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
              style={{ background: "#F2F2F7", color: "#8E8E93" }}
            >
              <Upload className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Import CSV</p>
              <p className="text-[11px]" style={{ color: "#8E8E93" }}>
                Pour les caisses sans API (DISH, TopOrder, etc.)
              </p>
            </div>
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={csvUploading}
            className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold disabled:opacity-50"
            style={{ background: "#F2F2F7", color: "#5865F2" }}
          >
            {csvUploading ? "Import…" : "Importer"}
          </button>
        </div>
        <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xls,.xlsx" onChange={uploadCsv} className="hidden" />
        {csvResult && (
          <p className="mt-2 text-[12px] font-medium" style={{ color: csvResult.startsWith("Erreur") ? "#DC2626" : "#15803D" }}>
            {csvResult}
          </p>
        )}
        <p className="mt-2 text-[11px]" style={{ color: "#AEAEB2" }}>
          Colonnes requises : date, montant. Optionnel : produit.
        </p>
      </div>
    </div>
  );
}
