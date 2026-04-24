"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Check } from "lucide-react";

interface Props {
  customerId: string;
  customerName: string;
  petName?: string;
  templateHint?: "reengagement" | "anniversary_pet" | "custom";
  open: boolean;
  onClose: () => void;
}

type Template = { label: string; title: string; message: string };

function getTemplates(customerName: string, petName?: string): Record<string, Template> {
  const first = customerName.split(" ")[0] ?? customerName;
  return {
    reengagement: {
      label: "Réengagement",
      title: "On pense à vous",
      message: `Bonjour ${first}, ça fait un moment qu'on n'a pas vu ${petName ?? "votre animal"} !\n\nSi vous souhaitez reprendre un rendez-vous, on sera ravis de vous retrouver. À bientôt !`,
    },
    anniversary_pet: {
      label: "Anniversaire",
      title: `Joyeux anniversaire ${petName ?? ""}`.trim(),
      message: `Bonjour ${first}, aujourd'hui c'est le grand jour pour ${petName ?? "votre animal"} !\n\nToute l'équipe lui souhaite un très joyeux anniversaire 🐾`,
    },
    custom: {
      label: "Message libre",
      title: "",
      message: "",
    },
  };
}

export function SendMessageModal({ customerId, customerName, petName, templateHint = "custom", open, onClose }: Props) {
  const templates = getTemplates(customerName, petName);
  const [activeTemplate, setActiveTemplate] = useState<keyof typeof templates>(templateHint);
  const [title, setTitle] = useState(templates[templateHint].title);
  const [message, setMessage] = useState(templates[templateHint].message);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyTemplate = (key: keyof typeof templates) => {
    setActiveTemplate(key);
    setTitle(templates[key].title);
    setMessage(templates[key].message);
    setError(null);
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      setError("L'objet et le message sont requis.");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const createRes = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          targetCustomerIds: [customerId],
          channel: "email",
        }),
      });
      if (!createRes.ok) {
        const d = await createRes.json().catch(() => ({}));
        throw new Error(d.error ?? "Erreur création du message");
      }
      const { campaignId } = await createRes.json();

      const sendRes = await fetch("/api/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      if (!sendRes.ok) {
        const d = await sendRes.json().catch(() => ({}));
        throw new Error(d.error ?? "Erreur envoi");
      }

      setSent(true);
      setTimeout(() => { setSent(false); onClose(); }, 1500);
    } catch (e: any) {
      setError(e.message ?? "Erreur inattendue");
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          style={{ background: "rgba(0,0,0,0.3)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            className="w-full max-w-md rounded-2xl"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", boxShadow: "0 12px 40px rgba(0,0,0,0.14)" }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", damping: 28, stiffness: 340 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
              <div>
                <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Envoyer un message</p>
                <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{customerName}</p>
              </div>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
                style={{ color: "#8E8E93" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Template chips */}
              <div className="flex flex-wrap gap-2">
                {(Object.keys(templates) as (keyof typeof templates)[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => applyTemplate(key)}
                    className="rounded-full px-3 py-1 text-[12px] font-semibold transition-all"
                    style={activeTemplate === key
                      ? { background: "#5865F2", color: "#FFFFFF" }
                      : { background: "#F2F2F7", color: "#8E8E93" }
                    }
                  >
                    {templates[key].label}
                  </button>
                ))}
              </div>

              {/* Objet */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide mb-1.5" style={{ color: "#8E8E93" }}>
                  Objet
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm outline-none transition-colors"
                  style={{ background: "#F2F2F7", color: "#1C1C1E", border: "1px solid transparent" }}
                  placeholder="Objet de votre message"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide mb-1.5" style={{ color: "#8E8E93" }}>
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  className="w-full resize-none rounded-xl px-3 py-2.5 text-sm outline-none transition-colors"
                  style={{ background: "#F2F2F7", color: "#1C1C1E", border: "1px solid transparent" }}
                  placeholder="Votre message…"
                />
              </div>

              {error && (
                <p className="text-xs rounded-xl px-3 py-2" style={{ background: "#FFE5E5", color: "#DC2626" }}>
                  {error}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2 px-5 pb-5">
              <button
                onClick={onClose}
                className="flex-1 rounded-xl py-2.5 text-sm font-medium transition-all"
                style={{ background: "#F2F2F7", color: "#1C1C1E" }}
              >
                Annuler
              </button>
              <button
                onClick={handleSend}
                disabled={sending || sent}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
                style={{ background: sent ? "#34C759" : "#5865F2", color: "#FFFFFF" }}
              >
                {sent ? (
                  <>
                    <Check className="h-4 w-4" />
                    Envoyé !
                  </>
                ) : sending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Envoyer
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
