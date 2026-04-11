"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Mail, Plus, X, Send, Users, CheckCircle, Clock, XCircle } from "lucide-react";
import type { JSONContent } from "@tiptap/core";

// ─── Dynamic import — Maily needs the browser DOM ─────────────────────────────
const MailyEditor = dynamic(
  () => import("@/app/(admin)/modeles/MailyEditor").then((m) => m.MailyEditor),
  { ssr: false }
);

// ─── Types ────────────────────────────────────────────────────────────────────

type CampaignStatus = "draft" | "sending" | "sent" | "failed";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: CampaignStatus | string;
  sent_count: number | null;
  created_at: string;
  sent_at: string | null;
}

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
    sent: {
      label: "Envoyé",
      icon: <CheckCircle className="h-3 w-3" />,
      className: "bg-green-900/60 text-green-400 border border-green-800",
    },
    sending: {
      label: "En cours",
      icon: <Clock className="h-3 w-3 animate-spin" />,
      className: "bg-amber-900/60 text-amber-400 border border-amber-800",
    },
    draft: {
      label: "Brouillon",
      icon: <Clock className="h-3 w-3" />,
      className: "bg-gray-800 text-gray-400 border border-gray-700",
    },
    failed: {
      label: "Échec",
      icon: <XCircle className="h-3 w-3" />,
      className: "bg-red-900/60 text-red-400 border border-red-800",
    },
  };
  const { label, icon, className } = config[status] ?? config.draft;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
      {icon}
      {label}
    </span>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  initialCampaigns: Record<string, unknown>[];
  eligibleCount: number;
}

export function CommunicationsClient({ initialCampaigns, eligibleCount }: Props) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(
    initialCampaigns as Campaign[]
  );
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [mailyJson, setMailyJson] = useState<JSONContent | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  function resetForm() {
    setName("");
    setSubject("");
    setMailyJson(undefined);
    setSendError("");
  }

  async function handleSend() {
    if (!name.trim() || !subject.trim()) {
      setSendError("Le nom interne et l'objet sont requis.");
      return;
    }
    setSending(true);
    setSendError("");
    try {
      const res = await fetch("/api/supergestion59/communications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          subject: subject.trim(),
          maily_json: mailyJson,
          send_immediately: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCampaigns((prev) => [data as Campaign, ...prev]);
        setShowModal(false);
        resetForm();
      } else {
        setSendError(data?.error ?? "Une erreur est survenue.");
      }
    } catch {
      setSendError("Impossible de contacter le serveur.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Communications</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Campagnes email envoyées aux prospects
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Nouvelle communication
        </button>
      </div>

      {/* Audience info card */}
      <div className="flex items-center gap-3 rounded-xl border border-indigo-800/50 bg-indigo-950/30 px-4 py-3">
        <Users className="h-5 w-5 shrink-0 text-indigo-400" />
        <p className="text-sm text-gray-300">
          <span className="font-semibold text-indigo-300">{eligibleCount}</span>{" "}
          prospect{eligibleCount !== 1 ? "s" : ""} éligible
          {eligibleCount !== 1 ? "s" : ""} (consentement RGPD + email valide, non
          désabonnés)
        </p>
      </div>

      {/* Campaigns table */}
      {campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-800 bg-gray-900 py-16 text-center">
          <Mail className="mb-3 h-10 w-10 text-gray-700" />
          <p className="text-sm font-medium text-gray-400">Aucune campagne envoyée</p>
          <p className="mt-1 text-xs text-gray-600">
            Créez votre première communication ci-dessus.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-800">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800 bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Campagne
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Envois
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Statut
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 bg-gray-950">
              {campaigns.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-gray-900/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{c.name}</p>
                    <p className="text-xs text-gray-500">{c.subject}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    {c.sent_count != null ? (
                      <span>
                        {c.sent_count}{" "}
                        <span className="text-xs text-gray-600">envoi{c.sent_count !== 1 ? "s" : ""}</span>
                      </span>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {(c.sent_at ?? c.created_at)
                      ? new Date(c.sent_at ?? c.created_at).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Compose Modal (full-screen overlay — Maily needs space) ──────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex flex-col bg-gray-950">
          {/* Modal header */}
          <div className="flex shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Nouvelle communication
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Sera envoyée à{" "}
                <span className="font-medium text-indigo-400">{eligibleCount}</span>{" "}
                prospect{eligibleCount !== 1 ? "s" : ""} éligible
                {eligibleCount !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Modal body — scrollable */}
          <div className="flex flex-1 flex-col overflow-y-auto">
            {/* Meta fields */}
            <div className="shrink-0 space-y-3 border-b border-gray-800 bg-gray-900/50 px-6 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-400">
                    Nom interne
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                    placeholder="Newsletter Avril 2026"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-400">
                    Objet de l&apos;email
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                    placeholder="Découvrez notre nouvelle offre"
                  />
                </div>
              </div>
            </div>

            {/* Maily editor */}
            <div className="flex-1 p-6">
              <p className="mb-3 text-xs font-medium text-gray-400">
                Corps de l&apos;email
              </p>
              <MailyEditor
                contentJson={mailyJson}
                onChange={(json) => setMailyJson(json)}
              />
            </div>
          </div>

          {/* Modal footer */}
          <div className="shrink-0 border-t border-gray-800 bg-gray-900 px-6 py-4">
            {sendError && (
              <p className="mb-3 rounded-lg bg-red-900/30 px-3 py-2 text-sm text-red-400">
                {sendError}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-600">
                L&apos;email sera envoyé immédiatement à tous les prospects éligibles.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-400 transition-colors hover:border-gray-600 hover:text-gray-200"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSend}
                  disabled={sending || eligibleCount === 0}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
                >
                  {sending ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Envoi en cours…
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Envoyer maintenant
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
