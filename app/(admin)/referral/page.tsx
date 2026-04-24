"use client";

import { useState, useTransition } from "react";
import { Gift, Phone, Store, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { pageEnter } from "@/lib/motion";

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const inputStyle = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.text };

export default function ReferralPage() {
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [boutiqueName, setBoutiqueName] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/referral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactName, phone, boutiqueName }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Erreur");
        return;
      }
      setSent(true);
      setContactName("");
      setPhone("");
      setBoutiqueName("");
    });
  };

  return (
    <motion.div {...pageEnter} className="max-w-lg space-y-10">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Parrainage</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Recommandez Récurrence à une autre boutique. Vous gagnez toutes les deux 1 mois offert.
        </p>
      </div>

      <div className="bento-card p-5">
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ background: "#FFF9E6" }}
          >
            <Gift className="h-4 w-4" style={{ color: "#92610A" }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: T.text }}>Comment ça marche ?</p>
            <p className="mt-0.5 text-[12px] leading-relaxed" style={{ color: T.textTer }}>
              Renseignez le contact d'une boutique que vous recommandez.
              On s'occupe du reste — vous recevrez toutes les deux 1 mois offert dès leur activation.
            </p>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
      {sent ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl p-6 text-center space-y-2"
          style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}
        >
          <p className="text-lg font-bold" style={{ color: "#15803D" }}>Demande envoyée ✓</p>
          <p className="text-sm" style={{ color: "#34C759" }}>On contacte la boutique très prochainement.</p>
          <button
            onClick={() => setSent(false)}
            className="mt-3 text-xs underline underline-offset-2 transition-colors"
            style={{ color: "#15803D" }}
          >
            Faire un autre parrainage
          </button>
        </motion.div>
      ) : (
        <motion.div
          key="form"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
              <User className="h-3 w-3" /> Prénom et nom du contact
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Sophie Martin"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
          </div>

          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
              <Phone className="h-3 w-3" /> Téléphone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="06 12 34 56 78"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
          </div>

          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
              <Store className="h-3 w-3" /> Nom de la boutique
            </label>
            <input
              type="text"
              value={boutiqueName}
              onChange={(e) => setBoutiqueName(e.target.value)}
              placeholder="La Petite Robe Noire"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none placeholder:text-[#AEAEB2]"
              style={inputStyle}
            />
          </div>

          {error && <p className="text-xs" style={{ color: "#DC2626" }}>{error}</p>}

          <button
            onClick={submit}
            disabled={isPending || !contactName || !phone || !boutiqueName}
            className="w-full rounded-xl py-3 text-sm font-semibold transition-all disabled:opacity-30"
            style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
          >
            {isPending ? "Envoi…" : "Envoyer le parrainage"}
          </button>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}
