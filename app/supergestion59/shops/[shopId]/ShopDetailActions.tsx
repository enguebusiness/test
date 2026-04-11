"use client";

import { useState } from "react";
import { Copy, Check, RefreshCw, Trash2, Link2, AlertTriangle, UserCog, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";

interface AdminUser {
  id: string;
  email: string;
  last_login_at: string | null;
  created_at: string;
}

interface ShopDetailActionsProps {
  shopId: string;
  shopName: string;
  loginUrl: string;
  adminUsers: AdminUser[];
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return { copied, copy };
}

export function ShopDetailActions({ shopId, shopName, loginUrl, adminUsers: initialAdmins }: ShopDetailActionsProps) {
  const router = useRouter();
  const loginCopy = useCopy();

  const [admins, setAdmins] = useState<AdminUser[]>(initialAdmins);

  // Invite modal
  const [showInvite, setShowInvite]     = useState(false);
  const [inviteEmail, setInviteEmail]   = useState("");
  const [inviting, setInviting]         = useState(false);
  const [inviteError, setInviteError]   = useState<string | null>(null);
  const [inviteUrl, setInviteUrl]       = useState<string | null>(null);
  const inviteCopy = useCopy();

  // Reset modal (remplace tous les comptes)
  const [showReset, setShowReset]       = useState(false);
  const [resetEmail, setResetEmail]     = useState("");
  const [resetting, setResetting]       = useState(false);
  const [resetError, setResetError]     = useState<string | null>(null);
  const [resetDoneUrl, setResetDoneUrl] = useState<string | null>(null);
  const resetCopy = useCopy();

  // Delete admin
  const [deletingId, setDeletingId]         = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Delete shop modal
  const [showDelete, setShowDelete]   = useState(false);
  const [totpCode, setTotpCode]       = useState("");
  const [deleting, setDeleting]       = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteError(null);
    const res = await fetch(`/api/supergestion59/shops/${shopId}/invite-admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail || undefined }),
    });
    setInviting(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setInviteError(d.error ?? "Erreur");
      return;
    }
    const d = await res.json();
    setInviteUrl(d.registrationUrl ?? null);
    router.refresh();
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
    setAdmins([]);
    router.refresh();
  };

  const handleDeleteAdmin = async (adminId: string) => {
    setDeletingId(adminId);
    const res = await fetch(`/api/supergestion59/shops/${shopId}/admins/${adminId}`, { method: "DELETE" });
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setAdmins(prev => prev.filter(a => a.id !== adminId));
      router.refresh();
    }
  };

  const handleDeleteShop = async (e: React.FormEvent) => {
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
    <div className="space-y-4">
      {/* Lien connexion direct */}
      <div>
        <p className="mb-1.5 text-xs text-gray-500">Lien de connexion direct</p>
        <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2">
          <Link2 className="h-3.5 w-3.5 shrink-0 text-gray-500" />
          <span className="flex-1 truncate font-mono text-xs text-gray-300">{loginUrl}</span>
          <button onClick={() => loginCopy.copy(loginUrl)} className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors">
            {loginCopy.copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Liste des gérants */}
      {admins.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs text-gray-500">Comptes gérants actifs ({admins.length})</p>
          <div className="rounded-lg border border-gray-700 divide-y divide-gray-800 overflow-hidden">
            {admins.map(admin => (
              <div key={admin.id} className="flex items-center justify-between px-3 py-2 bg-gray-800">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-200 truncate">{admin.email}</p>
                  <p className="text-[11px] text-gray-600">
                    {admin.last_login_at ? `Dernière connexion : ${admin.last_login_at.slice(0, 10)}` : "Jamais connecté"}
                  </p>
                </div>
                {confirmDeleteId === admin.id ? (
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <span className="text-[11px] text-red-400">Confirmer ?</span>
                    <button
                      onClick={() => handleDeleteAdmin(admin.id)}
                      disabled={deletingId === admin.id}
                      className="rounded px-2 py-1 text-[11px] font-semibold bg-red-800 text-red-200 hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      {deletingId === admin.id ? "…" : "Oui"}
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded p-1 text-gray-500 hover:text-gray-300 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(admin.id)}
                    className="shrink-0 ml-2 rounded p-1 text-gray-600 hover:text-red-400 hover:bg-red-950 transition-colors"
                    title="Supprimer ce compte"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Boutons d'action */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          onClick={() => { setShowInvite(true); setInviteUrl(null); setInviteError(null); setInviteEmail(""); }}
          className="flex items-center gap-1.5 rounded border border-gray-700 px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Inviter un gérant
        </button>

        <button
          onClick={() => { setShowReset(true); setResetDoneUrl(null); setResetError(null); setResetEmail(""); }}
          className="flex items-center gap-1.5 rounded border border-gray-700 px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-colors"
        >
          <UserCog className="h-3.5 w-3.5" />
          Recréer l&apos;accès gérant
        </button>

        <button
          onClick={() => setShowDelete(true)}
          className="flex items-center gap-1.5 rounded border border-red-900 px-3 py-1.5 text-xs text-red-500 hover:bg-red-950 hover:text-red-400 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Supprimer la boutique
        </button>
      </div>

      {/* Modal : Inviter un gérant */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-700 bg-gray-900 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <UserPlus className="mt-0.5 h-5 w-5 shrink-0 text-green-400" />
              <div>
                <h3 className="font-semibold text-white">Inviter un gérant</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Génère un lien d'inscription. Les comptes existants ne sont <strong className="text-gray-300">pas supprimés</strong>.
                </p>
              </div>
            </div>

            {inviteUrl ? (
              <div className="space-y-3">
                <p className="text-xs text-green-400">Lien d'invitation généré :</p>
                <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2">
                  <span className="flex-1 truncate font-mono text-xs text-gray-300">{inviteUrl}</span>
                  <button onClick={() => inviteCopy.copy(inviteUrl)} className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 transition-colors">
                    {inviteCopy.copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500">Valable 7 jours — à usage unique.</p>
                <button onClick={() => { setShowInvite(false); setInviteUrl(null); }} className="w-full rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors">
                  Fermer
                </button>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-gray-400">
                    Email du nouveau gérant <span className="text-gray-600">(optionnel)</span>
                  </label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    placeholder="gerant@boutique.fr"
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-green-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-gray-600">Si renseigné, l'invitation sera envoyée par email.</p>
                </div>
                {inviteError && <p className="text-xs text-red-500">{inviteError}</p>}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowInvite(false)} className="flex-1 rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" disabled={inviting} className="flex-1 rounded-lg bg-green-700 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:opacity-50 transition-colors">
                    {inviting ? "Génération…" : "Générer le lien"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal : Recréer l'accès gérant */}
      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-700 bg-gray-900 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <UserCog className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
              <div>
                <h3 className="font-semibold text-white">Recréer l&apos;accès gérant</h3>
                <p className="mt-1 text-xs text-gray-400">
                  <strong className="text-yellow-400">Tous</strong> les comptes gérants seront supprimés et leurs sessions révoquées. Un nouveau lien sera généré.
                </p>
              </div>
            </div>

            {resetDoneUrl ? (
              <div className="space-y-3">
                <p className="text-xs text-green-400">Comptes supprimés. Nouveau lien d'inscription :</p>
                <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2">
                  <span className="flex-1 truncate font-mono text-xs text-gray-300">{resetDoneUrl}</span>
                  <button onClick={() => resetCopy.copy(resetDoneUrl)} className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-700 transition-colors">
                    {resetCopy.copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500">Valable 7 jours — à usage unique.</p>
                <button onClick={() => setShowReset(false)} className="w-full rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors">
                  Fermer
                </button>
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-gray-400">
                    Email du nouveau gérant <span className="text-gray-600">(optionnel)</span>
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
                  <button type="button" onClick={() => setShowReset(false)} className="flex-1 rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" disabled={resetting} className="flex-1 rounded-lg bg-blue-700 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50 transition-colors">
                    {resetting ? "Traitement…" : "Recréer l'accès"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal : Supprimer la boutique */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-gray-700 bg-gray-900 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
              <div>
                <h3 className="font-semibold text-white">Supprimer &quot;{shopName}&quot; ?</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Cette action est <strong className="text-red-400">irréversible</strong>. Tous les clients, visites et données seront supprimés définitivement.
                </p>
              </div>
            </div>
            <form onSubmit={handleDeleteShop} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-gray-400">Code Authenticator pour confirmer</label>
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
              {deleteError && <p className="text-xs text-red-500">{deleteError}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => { setShowDelete(false); setTotpCode(""); setDeleteError(null); }} className="flex-1 rounded-lg border border-gray-700 py-2 text-sm text-gray-400 hover:bg-gray-800 transition-colors">
                  Annuler
                </button>
                <button type="submit" disabled={deleting || totpCode.replace(/\s/g, "").length !== 6} className="flex-1 rounded-lg bg-red-700 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50 transition-colors">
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
