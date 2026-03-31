"use client";

import { useState } from "react";
import { Send, Check, AlertCircle, Loader2 } from "lucide-react";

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
          Envoyé à tous vos clients avec opt-in confirmé.
        </p>
      </div>

      {state === "sent" && result && (
        <div className="flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: "#E8F8EE", border: "1px solid #A8E6BC" }}>
          <Check className="h-4 w-4 shrink-0" style={{ color: "#34C759" }} />
          <p className="text-sm font-semibold" style={{ color: "#1A7F3C" }}>
            Envoyé à {result.sent} client{result.sent > 1 ? "s" : ""} sur {result.total}
          </p>
        </div>
      )}

      {(state === "error" || error) && (
        <div className="flex items-center gap-3 rounded-2xl px-4 py-3" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
          <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#FF3B30" }} />
          <p className="text-sm" style={{ color: "#FF3B30" }}>{error}</p>
        </div>
      )}

      <button
        onClick={handleSend}
        disabled={state === "sending" || !subject.trim() || !body.trim()}
        className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-50 transition-all"
        style={{ background: "#5865F2" }}
      >
        {state === "sending"
          ? <><Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…</>
          : <><Send className="h-4 w-4" /> Envoyer à tous mes clients</>
        }
      </button>
    </div>
  );
}
