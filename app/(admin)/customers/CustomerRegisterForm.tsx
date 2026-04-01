"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { UserPlus, X } from "lucide-react";
import { Input } from "@/components/ui/input";

const T = {
  text: "#1C1C1E", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

interface CustomerRegisterFormProps {
  shopId: string;
}

export function CustomerRegisterForm({ shopId }: CustomerRegisterFormProps) {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/customers/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, email, shopId, marketingAccepted: marketing }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Erreur lors de l'inscription");
      setLoading(false);
      return;
    }

    setOpen(false);
    setFirstName("");
    setLastName("");
    setEmail("");
    setMarketing(false);
    router.push(`/admin/customers/${data.customerId}`);
    router.refresh();
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
        style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
      >
        <UserPlus className="h-3.5 w-3.5" />
        Nouveau client
      </button>

      <AnimatePresence>
      {open && (
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
      <motion.div
        className="w-full max-w-sm rounded-2xl"
        style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
        initial={{ opacity: 0, scale: 0.97, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid #F2F2F7" }}
        >
          <h2 className="text-sm font-semibold" style={{ color: T.text }}>Nouveau client</h2>
          <button
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 transition-colors hover:bg-[#F2F2F7]"
            style={{ color: T.textQ }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Prénom"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Marie"
              autoFocus
            />
            <Input
              label="Nom"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="DUPONT"
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="marie@exemple.fr"
            required
          />

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
              style={{ accentColor: T.accent }}
            />
            <span className="text-xs" style={{ color: T.textTer }}>
              Le client accepte de recevoir des offres personnalisées par email et que ses habitudes d'achat soient utilisées pour adapter le programme de fidélité (RGPD)
            </span>
          </label>

          {error && <p className="text-xs" style={{ color: "#DC2626" }}>{error}</p>}

          <p className="text-xs" style={{ color: T.textQ }}>
            Un email de confirmation avec le lien de carte de fidélité sera envoyé automatiquement.
          </p>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-xl py-2 text-sm transition-colors hover:bg-[#F2F2F7]"
              style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl py-2 text-sm font-semibold transition-all disabled:opacity-50"
              style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
            >
              {loading ? (
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                "Inscrire"
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
