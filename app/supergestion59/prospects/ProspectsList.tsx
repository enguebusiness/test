"use client";

import { useState, useRef, useCallback } from "react";
import { Users, Plus, ScanLine, Download, Search, X, Trash2, Mail } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProspectSource = "carte_main" | "carte_posée" | "manuel";

interface Prospect {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  job_title: string | null;
  source: ProspectSource | string;
  notes: string | null;
  opted_in: number | boolean;
  created_at: string;
}

interface ProspectForm {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  company: string;
  job_title: string;
  source: ProspectSource;
  notes: string;
  opted_in: boolean;
}

const EMPTY_FORM: ProspectForm = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  company: "",
  job_title: "",
  source: "manuel",
  notes: "",
  opted_in: false,
};

// ─── Business card parser ─────────────────────────────────────────────────────

function parseBusinessCard(text: string): Partial<ProspectForm> {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  const emailMatch = text.match(/[\w.-]+@[\w.-]+\.[a-z]{2,}/i);
  const email = emailMatch?.[0] ?? "";

  const phoneMatch = text.match(/(?:(?:\+33|0033|0)[1-9])(?:[\s.-]?\d{2}){4}/);
  const phone = phoneMatch?.[0] ?? "";

  const remaining = lines.filter(
    (l) =>
      !l.includes("@") &&
      !l.match(/(?:\+33|0)[1-9][\s.-]?\d/) &&
      l.length > 1
  );

  const nameParts = (remaining[0] ?? "").split(" ");

  return {
    first_name: nameParts[0] ?? "",
    last_name: nameParts.slice(1).join(" ") ?? "",
    email,
    phone,
    company: remaining[1] ?? "",
    job_title: remaining[2] ?? "",
  };
}

// ─── Source badge ─────────────────────────────────────────────────────────────

function SourceBadge({ source }: { source: string }) {
  const config: Record<string, { label: string; className: string }> = {
    carte_main: {
      label: "Carte en main",
      className: "bg-green-900/60 text-green-400 border border-green-800",
    },
    "carte_posée": {
      label: "Carte posée",
      className: "bg-blue-900/60 text-blue-400 border border-blue-800",
    },
    manuel: {
      label: "Manuel",
      className: "bg-gray-800 text-gray-400 border border-gray-700",
    },
  };
  const { label, className } = config[source] ?? config.manuel;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ first, last }: { first: string | null; last: string | null }) {
  const initials = `${(first ?? "?")[0] ?? "?"}${(last ?? "")[0] ?? ""}`.toUpperCase();
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
      {initials}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  initialProspects: Record<string, unknown>[];
}

export function ProspectsList({ initialProspects }: Props) {
  const [prospects, setProspects] = useState<Prospect[]>(
    initialProspects as Prospect[]
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [search, setSearch] = useState("");
  const [filterSource, setFilterSource] = useState<"all" | ProspectSource>("all");
  const [saving, setSaving] = useState(false);
  const [newProspect, setNewProspect] = useState<ProspectForm>(EMPTY_FORM);
  const [scanning, setScanning] = useState(false);
  const [rawText, setRawText] = useState("");
  const [scanError, setScanError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── Filter ───────────────────────────────────────────────────────────────

  const filtered = prospects.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      [p.first_name, p.last_name, p.email, p.company, p.phone]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    const matchesSource =
      filterSource === "all" || p.source === filterSource;
    return matchesSearch && matchesSource;
  });

  // ─── Add ──────────────────────────────────────────────────────────────────

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/supergestion59/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProspect),
      });
      if (res.ok) {
        const created = await res.json();
        setProspects((prev) => [created, ...prev]);
        setShowAddModal(false);
        setNewProspect(EMPTY_FORM);
        setRawText("");
      }
    } finally {
      setSaving(false);
    }
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async function handleDelete(id: string) {
    await fetch(`/api/supergestion59/prospects/${id}`, { method: "DELETE" });
    setProspects((prev) => prev.filter((p) => p.id !== id));
    setDeleteConfirm(null);
  }

  // ─── OCR ──────────────────────────────────────────────────────────────────

  const scanImage = useCallback(async (file: File) => {
    setScanning(true);
    setScanError("");
    try {
      const Tesseract = (await import("tesseract.js")).default;
      const {
        data: { text },
      } = await Tesseract.recognize(file, "fra+eng", {
        logger: () => {},
      });
      const parsed = parseBusinessCard(text);
      setRawText(text);
      setNewProspect((prev) => ({
        ...prev,
        ...parsed,
        source: "carte_main" as ProspectSource,
      }));
      setShowScanModal(false);
      setShowAddModal(true);
    } catch (err) {
      console.error("OCR error", err);
      setScanError("Impossible de lire la carte. Essayez une photo plus nette.");
    } finally {
      setScanning(false);
    }
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) scanImage(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) scanImage(file);
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  const SOURCE_PILLS: { value: "all" | ProspectSource; label: string }[] = [
    { value: "all", label: "Toutes sources" },
    { value: "carte_main", label: "Carte en main" },
    { value: "carte_posée", label: "Carte posée" },
    { value: "manuel", label: "Manuel" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-white">Prospects</h1>
            <span className="rounded-full bg-indigo-900 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
              {prospects.length}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-gray-500">
            Contacts commerciaux et cards scannées
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/api/supergestion59/prospects/export"
            target="_blank"
            className="flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium text-gray-300 transition-colors hover:border-gray-600 hover:text-white"
          >
            <Download className="h-4 w-4" />
            Exporter CSV
          </a>
          <button
            onClick={() => {
              setRawText("");
              setScanError("");
              setShowScanModal(true);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium text-gray-300 transition-colors hover:border-gray-600 hover:text-white"
          >
            <ScanLine className="h-4 w-4" />
            Scanner une carte
          </button>
          <button
            onClick={() => {
              setNewProspect(EMPTY_FORM);
              setRawText("");
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Ajouter manuellement
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Rechercher…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-800 bg-gray-900 py-2 pl-9 pr-3 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {SOURCE_PILLS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setFilterSource(value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filterSource === value
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-800 bg-gray-900 py-16 text-center">
          <Users className="mb-3 h-10 w-10 text-gray-700" />
          <p className="text-sm font-medium text-gray-400">Aucun prospect trouvé</p>
          <p className="mt-1 text-xs text-gray-600">
            {search || filterSource !== "all"
              ? "Essayez d'ajuster vos filtres."
              : "Ajoutez votre premier contact ci-dessus."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-800">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-800 bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Contact
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Source
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Ajouté le
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 bg-gray-950">
              {filtered.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-gray-900/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar first={p.first_name} last={p.last_name} />
                      <div>
                        <p className="font-medium text-white">
                          {[p.first_name, p.last_name].filter(Boolean).join(" ") || "—"}
                        </p>
                        {p.company && (
                          <p className="text-xs text-gray-500">
                            {p.company}
                            {p.job_title ? ` · ${p.job_title}` : ""}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {p.email ? (
                      <a
                        href={`mailto:${p.email}`}
                        className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        {p.email}
                      </a>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <SourceBadge source={p.source} />
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {p.created_at
                      ? new Date(p.created_at).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {deleteConfirm === p.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs text-gray-400">Confirmer ?</span>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="rounded px-2 py-1 text-xs font-medium text-red-400 hover:bg-red-900/40 hover:text-red-300"
                        >
                          Oui, supprimer
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="rounded px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-800 hover:text-gray-300"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(p.id)}
                        className="rounded p-1.5 text-gray-600 transition-colors hover:bg-red-900/30 hover:text-red-400"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Scan Modal ───────────────────────────────────────────────────────── */}
      {showScanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-gray-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <h2 className="text-base font-semibold text-white">
                Scanner une carte de visite
              </h2>
              <button
                onClick={() => setShowScanModal(false)}
                className="rounded-md p-1 text-gray-500 hover:bg-gray-800 hover:text-gray-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {scanning ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-800 py-10">
                  <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                  <p className="text-sm text-gray-400">Analyse en cours…</p>
                </div>
              ) : (
                <>
                  {/* Camera / file input */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed py-10 transition-colors ${
                      isDragging
                        ? "border-indigo-500 bg-indigo-950/30"
                        : "border-gray-700 hover:border-indigo-600 hover:bg-indigo-950/10"
                    }`}
                  >
                    <ScanLine className="mb-2 h-8 w-8 text-gray-500" />
                    <p className="text-sm font-medium text-gray-300">
                      Prendre une photo ou importer
                    </p>
                    <p className="mt-1 text-xs text-gray-600">
                      Glissez une image ici, ou cliquez pour ouvrir l&apos;appareil photo
                    </p>
                  </div>

                  {/* Hidden file input — capture="environment" for mobile camera */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  {scanError && (
                    <p className="rounded-lg bg-red-900/30 px-3 py-2 text-sm text-red-400">
                      {scanError}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Modal ─────────────────────────────────────────────────── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-800 bg-gray-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Nouveau prospect
                </h2>
                {rawText && (
                  <p className="mt-0.5 text-xs text-indigo-400">
                    Données pré-remplies depuis une carte scannée — vérifiez avant de valider
                  </p>
                )}
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setRawText("");
                }}
                className="rounded-md p-1 text-gray-500 hover:bg-gray-800 hover:text-gray-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="max-h-[75vh] overflow-y-auto">
              <div className="space-y-4 p-6">
                {/* OCR raw text preview */}
                {rawText && (
                  <div>
                    <p className="mb-1 text-xs font-medium text-gray-500">
                      Texte brut extrait (OCR)
                    </p>
                    <pre className="max-h-24 overflow-y-auto rounded-lg bg-gray-950 p-3 text-xs text-gray-400 whitespace-pre-wrap">
                      {rawText}
                    </pre>
                  </div>
                )}

                {/* Name row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-400">
                      Prénom
                    </label>
                    <input
                      type="text"
                      value={newProspect.first_name}
                      onChange={(e) =>
                        setNewProspect((p) => ({ ...p, first_name: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                      placeholder="Jean"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-400">
                      Nom
                    </label>
                    <input
                      type="text"
                      value={newProspect.last_name}
                      onChange={(e) =>
                        setNewProspect((p) => ({ ...p, last_name: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                      placeholder="Dupont"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-400">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newProspect.email}
                    onChange={(e) =>
                      setNewProspect((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                    placeholder="jean.dupont@exemple.fr"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-400">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={newProspect.phone}
                    onChange={(e) =>
                      setNewProspect((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                    placeholder="06 12 34 56 78"
                  />
                </div>

                {/* Company + Job */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-400">
                      Entreprise
                    </label>
                    <input
                      type="text"
                      value={newProspect.company}
                      onChange={(e) =>
                        setNewProspect((p) => ({ ...p, company: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                      placeholder="Acme Corp"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-400">
                      Poste
                    </label>
                    <input
                      type="text"
                      value={newProspect.job_title}
                      onChange={(e) =>
                        setNewProspect((p) => ({ ...p, job_title: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                      placeholder="Directeur commercial"
                    />
                  </div>
                </div>

                {/* Source */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-400">
                    Source
                  </label>
                  <select
                    value={newProspect.source}
                    onChange={(e) =>
                      setNewProspect((p) => ({
                        ...p,
                        source: e.target.value as ProspectSource,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                  >
                    <option value="carte_main">Carte en main</option>
                    <option value="carte_posée">Carte posée</option>
                    <option value="manuel">Manuel</option>
                  </select>
                </div>

                {/* Notes */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-400">
                    Notes
                  </label>
                  <textarea
                    rows={3}
                    value={newProspect.notes}
                    onChange={(e) =>
                      setNewProspect((p) => ({ ...p, notes: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-800 bg-gray-950 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 resize-none"
                    placeholder="Rencontré au salon X, intéressé par l'offre Y…"
                  />
                </div>

                {/* RGPD consent */}
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-800 p-3 hover:border-gray-700">
                  <input
                    type="checkbox"
                    checked={newProspect.opted_in}
                    onChange={(e) =>
                      setNewProspect((p) => ({ ...p, opted_in: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 accent-indigo-600"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-200">
                      Consentement RGPD
                    </p>
                    <p className="text-xs text-gray-500">
                      La personne accepte de recevoir des communications commerciales.
                    </p>
                  </div>
                </label>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 border-t border-gray-800 px-6 py-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setRawText("");
                  }}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-400 transition-colors hover:border-gray-600 hover:text-gray-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Enregistrement…
                    </>
                  ) : (
                    "Confirmer et enregistrer"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
