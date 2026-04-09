"use client";

import { useState } from "react";
import { Copy, Check, RefreshCw, Trash2, Link2, AlertTriangle, UserCog } from "lucide-react";
import { useRouter } from "next/navigation";

interface ShopDetailActionsProps {
  registrationUrl: string | null;
  shopId: string;
  shopName: string;
  loginUrl: string;
}

export function ShopDetailActions({ registrationUrl: initial, shopId, shopName, loginUrl }: ShopDetailActionsProps) {
  const [url, setUrl] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [copiedLogin, setCopiedLogin] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Reset admin modal state
  const [showReset,       setShowReset]       = useState(false);
  const [resetEmail,      setResetEmail]       = useState("");
  const [resetting,       setResetting]        = useState(false);
  const [resetError,      setResetError]       = useState<string | null>(null);
  const [resetDoneUrl,    setResetDoneUrl]     = useState<string | null>(null);
  const [resetCopied,     setResetCopied]      = useState(false);

  // Delete modal state
  const [showDelete, setShowDelete] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const router = useRouter();

  const handleGenerate = async () => {
    setGenerating(true);
    const res = await fetch(`/api/supergestion59/shops/${shopId}/registration-token`, { method: "POST" });
    const data = await res.json();
    if (data.registrationUrl) { setUrl(data.registrationUrl); router.refresh(); }
    setGenerating(false);
  };

  const handleCopy = () => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLogin = () => {
    navigator.clipboard.writeText(loginUrl);
    setCopiedLogin(true);
    setTimeout(() => setCopiedLogin(false), 2000);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetting(true);
    setResetError(null);
    const res = await fetch(`/api/supergestion59/shops/${shopId}/reset-admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newEmail: resetEmail || undefined }),
    });
    setResetting(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setResetError(d.error ?? "Erreur");
      return;
    }
    const d = await res.json();
    setResetDoneUrl(d.registrationUrl ?? null);
    router.refresh();
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    setDeleteError(null);
    const res = await fetch(`/api/supergestion59/shops/${shopId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ totpCode }),
    });
    setDeleting(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setDeleteError(d.error ?? "Erreur");
      return;
    }
    router.push("/supergestion59/shops");
  };

  return (
    <div className="space-y-3">
      {/* Lien connexion direct */}
      <div>
        <p className="mb-1.5 text-xs text-gray-500">Lien de connexion direct (à envoyer à la gérante)</p>
        <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-gray-500" />
          <span className="flex-1 truncate font-mono text-xs text-gray-300">{loginUrl}</span>
          <button
            onClick={handleCopyLogin}
            className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors"
          >
            {copiedLogin ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Lien inscription */}
      <div>
        <p className="mb-1.5 text-xs text-gray-500">Lien d'inscription gérante</p>
        {url && (
          <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 mb-2">
            <span className="flex-1 truncate font-mono text-xs text-gray-300">{url}</span>
            <button onClick={handleCopy} className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors">
              {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        )}
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-1.5 rounded border border-gray-700 px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-800 hover:text-gray-200 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
          {url ? "Régénérer un lien" : "Générer un lien d'inscription"}
        </button>
        {url && <p className="mt-1 text-xs text-gray-600">Valable 7 jours — à usage unique.</p>}
      </div>

      {/* Recréer compte gérant */}
      <div className="border-t border-gray-800 pt-3">
        <button
          onClick={() => { setShowReset(true); setResetDoneUrl(null); setResetError(null); setResetEmail(""); }}
          className="flex items-center gap-1.5 rounded border border-gray-700 px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
        >
          <UserCog className="h-3.5 w-3.5" />
          Recréer le compte gérant
        </button>
      </div>

      {/* Suppression */}
      <div className="border-t border-gray-800 pt-3">
        <button
          onClick={() => setShowDelete(true)}
          className="flex items-center gap-1.5 rounded border border-red-900 px-3 py-1.5 text-xs text-red-500 hover:bg-red-950 hover:text-red-400 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Supprimer la boutique
        </button>
      </div>

      {/* Modal recréation compte gérant */}
      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-700 bg-gray-900 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <UserCog className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
              <div>
                <h3 className="font-semibold text-white">Recréer l'accès gérant</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Le compte gérant actuel sera <strong className="text-yellow-400">supprimé</strong> et toutes ses sessions révoquées. Un nouveau lien d'inscription sera généré.
                </p>
              </div>
            </div>

            {resetDoneUrl ? (
              <div className="space-y-3">
                <p className="text-xs text-green-400">Compte supprimé. Nouveau lien d'inscription :</p>
                <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2">
                  <span className="flex-1 truncate font-mono text-xs text-gray-300">{resetDoneUrl}</span>
                  <button
                    onClick={() => { navigator.clipboard.writeText(resetDoneUrl); setResetCopied(true); setTimeout(() => setResetCopied(false), 2000); }}
                    className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors"
                  >
                    {resetCopied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500">Valable 7 jours — à usage unique.</p>
                <button
                  onClick={() => setShowReset(false)}
                  className="w-full rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-gray-400">
                    Nouvel email gérant <span className="text-gray-600">(optionnel — pour envoyer le lien)</span>
                  </label>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={e => setResetEmail(e.target.value)}
                    placeholder="nouveau@boutique.fr"
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {resetError && <p className="text-xs text-red-500">{resetError}</p>}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReset(false)}
                    className="flex-1 rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={resetting}
                    className="flex-1 rounded-lg bg-blue-700 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50 transition-colors"
                  >
                    {resetting ? "Traitement…" : "Recréer l'accès"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal confirmation suppression */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-700 bg-gray-900 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
              <div>
                <h3 className="font-semibold text-white">Supprimer "{shopName}" ?</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Cette action est <strong className="text-red-400">irréversible</strong>. Tous les clients, visites et données seront supprimés définitivement.
                </p>
              </div>
            </div>

            <form onSubmit={handleDelete} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-gray-400">
                  Code Authenticator pour confirmer
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9 ]{6,7}"
                  maxLength={7}
                  value={totpCode}
                  onChange={e => setTotpCode(e.target.value)}
                  placeholder="000 000"
                  autoFocus
                  required
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-center font-mono text-lg tracking-widest text-white placeholder-gray-600 focus:border-red-500 focus:outline-none"
                />
              </div>

              {deleteError && (
                <p className="text-xs text-red-500">{deleteError}</p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setShowDelete(false); setTotpCode(""); setDeleteError(null); }}
                  className="flex-1 rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={deleting || totpCode.replace(/\s/g, "").length !== 6}
                  className="flex-1 rounded-lg bg-red-700 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50 transition-colors"
                >
                  {deleting ? "Suppression…" : "Supprimer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
