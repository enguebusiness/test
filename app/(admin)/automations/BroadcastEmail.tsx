"use client";

import { useState } from "react";
import { Send, Check, AlertCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const BROADCAST_TEMPLATES = [
  {
    label: "Printemps 🌸",
    subject: "La toilette de printemps, c'est maintenant 🌸",
    body: "Bonjour,\n\nAvec l'arrivée du printemps, c'est le bon moment pour une belle séance de toilettage. Les premiers beaux jours approchent — votre chien mérite d'être au top !\n\nN'attendez plus pour prendre rendez-vous.\n\nÀ très bientôt !",
  },
  {
    label: "Promo ✨",
    subject: "Une petite surprise pour vous ✨",
    body: "Bonjour,\n\nJ'ai une petite surprise pour mes clients fidèles — passez me voir à la boutique pour en profiter.\n\nÀ bientôt !",
  },
  {
    label: "Info boutique 📢",
    subject: "Infos pratiques sur la boutique",
    body: "Bonjour,\n\nJe voulais vous informer de quelques nouveautés :\n\n[Votre message ici]\n\nMerci pour votre confiance, à très bientôt !",
  },
  {
    label: "Événement 📸",
    subject: "Un événement pas comme les autres !",
    body: "Bonjour,\n\nJ'organise quelque chose de spécial prochainement et je voulais vous en informer en avant-première.\n\n[Détails ici]\n\nJ'espère vous y voir !",
  },
];

export function BroadcastEmail() {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [result, setResult] = useState<{ sent: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    if (!subject.trim() || !body.trim()) return;
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/admin/broadcast-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); setState("error"); return; }
      setResult({ sent: data.sent, total: data.total });
      setState("sent");
      setSubject("");
      setBody("");
    } catch {
      setError("Erreur réseau");
      setState("error");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "#8E8E93" }}>Modèles prêts à l'emploi</p>
        <div className="flex flex-wrap gap-2">
          {BROADCAST_TEMPLATES.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => { setSubject(t.subject); setBody(t.body); }}
              className="rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95"
              style={{ background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFF" }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Sujet de l'email</label>
        <input
          type="text"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Ex : Shooting photo avec vos chiens 📸"
          className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
          style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
        />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1.5" style={{ color: "#8E8E93" }}>Message</label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          rows={5}
          placeholder={"Bonjour,\n\nJ'organise un shooting photo avec vos chiens le samedi 12 avril...\n\nÀ très bientôt !"}
          className="w-full rounded-2xl px-4 py-3 text-sm outline-none resize-none"
          style={{ background: "#F2F2F7", color: "#1C1C1E", border: "none" }}
        />
        <p className="mt-1 text-[11px]" style={{ color: "#AEAEB2" }}>
          Envoyé à toutes vos clientes qui ont accepté vos messages.
        </p>
      </div>

      <AnimatePresence>
        {state === "sent" && result && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: "spring", damping: 30, stiffness: 200 }}
            className="flex items-center gap-3 rounded-2xl px-4 py-3"
            style={{ background: "#E8F8EE", border: "1px solid #A8E6BC" }}
          >
            <Check className="h-4 w-4 shrink-0" style={{ color: "#34C759" }} />
            <p className="text-sm font-semibold" style={{ color: "#1A7F3C" }}>
              Envoyé à {result.sent} client{result.sent > 1 ? "s" : ""} sur {result.total}
            </p>
          </motion.div>
        )}

        {(state === "error" || error) && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: "spring", damping: 30, stiffness: 200 }}
            className="flex items-center gap-3 rounded-2xl px-4 py-3"
            style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}
          >
            <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#FF3B30" }} />
            <p className="text-sm" style={{ color: "#FF3B30" }}>{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={handleSend}
        disabled={state === "sending" || !subject.trim() || !body.trim()}
        className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-50 transition-all"
        style={{ background: "#5865F2" }}
      >
        {state === "sending"
          ? <><Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…</>
          : <><Send className="h-4 w-4" /> Envoyer à toutes mes clientes</>
        }
      </button>
    </div>
  );
}
