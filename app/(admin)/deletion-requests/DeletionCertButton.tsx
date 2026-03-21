"use client";

import { FileCheck } from "lucide-react";

interface Props {
  requestId: string;
  customerEmail: string;
  processedAt: string;
}

export function DeletionCertButton({ requestId, customerEmail, processedAt }: Props) {
  const generate = () => {
    const lines = [
      "═══════════════════════════════════════════════════════",
      "        CERTIFICAT D'EFFACEMENT — RGPD Art. 17",
      "═══════════════════════════════════════════════════════",
      "",
      `Date d'émission   : ${new Date().toLocaleString("fr-FR")}`,
      `Référence demande : ${requestId}`,
      `Client concerné   : ${customerEmail}`,
      `Date de traitement: ${new Date(processedAt).toLocaleString("fr-FR")}`,
      "",
      "Nous certifions que les données personnelles du client",
      "mentionné ci-dessus ont été définitivement effacées de",
      "nos systèmes conformément au Règlement Général sur la",
      "Protection des Données (RGPD), article 17.",
      "",
      "Les données supprimées incluent :",
      "  • Identité et coordonnées",
      "  • Historique des visites",
      "  • Bons de réduction",
      "  • Données de fidélité",
      "",
      "Ce certificat constitue une preuve de conformité RGPD.",
      "",
      "═══════════════════════════════════════════════════════",
    ];

    const text = lines.join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificat_effacement_${requestId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={generate}
      className="flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] transition-colors hover:text-white/55"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "0.5px solid rgba(229,229,229,0.1)",
        color: "rgba(229,229,229,0.35)",
      }}
      title="Générer le certificat d'effacement"
    >
      <FileCheck className="h-3 w-3" />
      Certificat
    </button>
  );
}
