"use client";

import { useState, useRef } from "react";
import { Check, Upload, ChevronDown, ChevronUp, Copy } from "lucide-react";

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
  connectHref?: string;
}

const PROVIDERS: ProviderRow[] = [
  { key: "sumup",    label: "SumUp",    initial: "S", connectHref: "/api/admin/pos/sumup"   },
  { key: "zettle",   label: "Zettle",   initial: "Z", connectHref: "/api/admin/pos/zettle"  },
  { key: "square",   label: "Square",   initial: "Q", connectHref: "/api/admin/pos/square"  },
  { key: "hiboutik", label: "Hiboutik", initial: "H" },
];

const T = { accent: "#5865F2", border: "#E5E5EA", bg: "#F2F2F7", text: "#1C1C1E", textTer: "#8E8E93" };

export function PosConnectionCard({
  connections,
}: {
  connections: Record<string, PosConnection | null>;
}) {
  const [disconnecting, setDisconnecting]   = useState<string | null>(null);
  const [csvUploading, setCsvUploading]     = useState(false);
  const [csvResult, setCsvResult]           = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Hiboutik form state
  const [hiboutikOpen, setHiboutikOpen]   = useState(false);
  const [hibAccount, setHibAccount]       = useState("");
  const [hibEmail, setHibEmail]           = useState("");
  const [hibApiKey, setHibApiKey]         = useState("");
  const [hibSaving, setHibSaving]         = useState(false);
  const [hibError, setHibError]           = useState<string | null>(null);
  const [hibWebhookUrl, setHibWebhookUrl] = useState<string | null>(null);
  const [hibCopied, setHibCopied]         = useState(false);

  // Hiboutik import state
  const [hibImporting, setHibImporting]   = useState(false);
  const [hibImportResult, setHibImportResult] = useState<string | null>(null);

  const disconnect = async (provider: string) => {
    setDisconnecting(provider);
    if (provider === "hiboutik") {
      await fetch("/api/admin/pos/hiboutik", { method: "DELETE" });
    } else {
      await fetch("/api/admin/pos/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
    }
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

  const connectHiboutik = async () => {
    setHibSaving(true);
    setHibError(null);
    setHibWebhookUrl(null);
    try {
      const res = await fetch("/api/admin/pos/hiboutik", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account: hibAccount, email: hibEmail, apiKey: hibApiKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHibError(data.error ?? "Erreur de connexion");
      } else {
        setHibWebhookUrl(data.webhookUrl);
        setHibApiKey("");
      }
    } finally {
      setHibSaving(false);
    }
  };

  const importHiboutik = async () => {
    setHibImporting(true);
    setHibImportResult(null);
    try {
      const res = await fetch("/api/admin/pos/hiboutik/import", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setHibImportResult(`${data.imported} client${data.imported > 1 ? "s" : ""} importé${data.imported > 1 ? "s" : ""} · ${data.updated} mis à jour`);
      } else {
        setHibImportResult(data.error ?? "Erreur");
      }
    } finally {
      setHibImporting(false);
    }
  };

  const copyWebhookUrl = () => {
    if (!hibWebhookUrl) return;
    navigator.clipboard.writeText(hibWebhookUrl).then(() => {
      setHibCopied(true);
      setTimeout(() => setHibCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-3">
      {PROVIDERS.map(({ key, label, initial, connectHref }) => {
        const conn      = connections[key] ?? null;
        const connected = conn?.active ?? false;

        // ── Hiboutik : rendu spécial ──────────────────────────────────────────
        if (key === "hiboutik") {
          return (
            <div key={key} className="rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: `1px solid ${connected ? "#BBF7D0" : T.border}` }}>
              {/* Ligne principale */}
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                    style={{ background: connected ? "#E8F8EE" : T.bg, color: connected ? "#15803D" : T.textTer }}
                  >
                    {connected ? <Check className="h-4 w-4" /> : initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: T.text }}>{label}</p>
                    <p className="text-[11px] truncate" style={{ color: T.textTer }}>
                      {connected
                        ? `Connecté${conn?.merchant_id ? ` · ${conn.merchant_id}.hiboutik.com` : ""}`
                        : "Connexion par clé API"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {connected && (
                    <>
                      <button
                        onClick={importHiboutik}
                        disabled={hibImporting}
                        className="rounded-xl px-3 py-1.5 text-[12px] font-semibold disabled:opacity-50"
                        style={{ background: "#EEF0FF", color: T.accent }}
                      >
                        {hibImporting ? "Import…" : "Importer clients"}
                      </button>
                      <button
                        onClick={() => disconnect("hiboutik")}
                        disabled={disconnecting === "hiboutik"}
                        className="rounded-xl px-3 py-1.5 text-[12px] font-semibold disabled:opacity-50"
                        style={{ background: "#FFF5F5", color: "#DC2626" }}
                      >
                        {disconnecting === "hiboutik" ? "…" : "Déconnecter"}
                      </button>
                    </>
                  )}
                  {!connected && (
                    <button
                      onClick={() => setHiboutikOpen(o => !o)}
                      className="flex items-center gap-1 rounded-xl px-4 py-1.5 text-[12px] font-semibold"
                      style={{ background: T.accent, color: "#FFFFFF" }}
                    >
                      Connecter
                      {hiboutikOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Résultat import */}
              {hibImportResult && (
                <div className="px-4 pb-3">
                  <p className="text-[12px] font-medium" style={{ color: hibImportResult.startsWith("Erreur") ? "#DC2626" : "#15803D" }}>
                    {hibImportResult}
                  </p>
                </div>
              )}

              {/* Formulaire de connexion */}
              {!connected && hiboutikOpen && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t" style={{ borderColor: T.border }}>
                  {!hibWebhookUrl ? (
                    <>
                      <p className="text-[11px]" style={{ color: T.textTer }}>
                        Trouvez votre clé API dans Hiboutik → Paramètres → API.
                      </p>
                      <div className="space-y-2">
                        <input
                          value={hibAccount}
                          onChange={e => setHibAccount(e.target.value)}
                          placeholder="Nom du compte (ex: maboutique)"
                          className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                          style={{ borderColor: T.border }}
                        />
                        <input
                          value={hibEmail}
                          onChange={e => setHibEmail(e.target.value)}
                          placeholder="Email Hiboutik"
                          type="email"
                          className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                          style={{ borderColor: T.border }}
                        />
                        <input
                          value={hibApiKey}
                          onChange={e => setHibApiKey(e.target.value)}
                          placeholder="Clé API Hiboutik"
                          type="password"
                          className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
                          style={{ borderColor: T.border }}
                        />
                      </div>
                      {hibError && (
                        <p className="text-[12px]" style={{ color: "#DC2626" }}>{hibError}</p>
                      )}
                      <button
                        onClick={connectHiboutik}
                        disabled={hibSaving || !hibAccount || !hibEmail || !hibApiKey}
                        className="w-full rounded-xl py-2 text-sm font-semibold disabled:opacity-50"
                        style={{ background: T.accent, color: "#fff" }}
                      >
                        {hibSaving ? "Vérification…" : "Enregistrer la connexion"}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-[12px] font-semibold" style={{ color: "#15803D" }}>
                        ✓ Connexion réussie ! Configurez le webhook dans Hiboutik.
                      </p>
                      <p className="text-[11px]" style={{ color: T.textTer }}>
                        Dans Hiboutik → Paramètres → API → Webhooks, ajoutez cette URL pour l&apos;événement <strong>sale</strong> :
                      </p>
                      <div className="flex items-center gap-2 rounded-xl p-2 text-[11px] font-mono break-all" style={{ background: T.bg }}>
                        <span className="flex-1" style={{ color: T.text }}>{hibWebhookUrl}</span>
                        <button onClick={copyWebhookUrl} className="shrink-0 p-1 rounded-lg hover:bg-white" style={{ color: hibCopied ? "#15803D" : T.textTer }}>
                          {hibCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <button
                        onClick={() => window.location.reload()}
                        className="w-full rounded-xl py-2 text-sm font-semibold"
                        style={{ background: "#E8F8EE", color: "#15803D" }}
                      >
                        Terminé
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        }

        // ── OAuth providers (SumUp, Zettle, Square) ───────────────────────────
        return (
          <div
            key={key}
            className="flex items-center justify-between rounded-2xl px-4 py-3"
            style={{ background: "#FFFFFF", border: `1px solid ${connected ? "#BBF7D0" : T.border}` }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                style={{ background: connected ? "#E8F8EE" : T.bg, color: connected ? "#15803D" : T.textTer }}
              >
                {connected ? <Check className="h-4 w-4" /> : initial}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{label}</p>
                <p className="text-[11px] truncate" style={{ color: T.textTer }}>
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
                style={{ background: T.accent, color: "#FFFFFF" }}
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
        style={{ background: "#FFFFFF", border: `1px solid ${T.border}` }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
              style={{ background: T.bg, color: T.textTer }}
            >
              <Upload className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold" style={{ color: T.text }}>Import CSV</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>
                Pour les caisses sans API (DISH, TopOrder, etc.)
              </p>
            </div>
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={csvUploading}
            className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold disabled:opacity-50"
            style={{ background: T.bg, color: T.accent }}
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
