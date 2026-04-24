"use client";

import { useEffect, useState } from "react";
import { MessageSquare, CheckCircle2, XCircle, Users } from "lucide-react";
import { motion } from "framer-motion";
import { pageEnter } from "@/lib/motion";

interface SmsStats {
  sentThisMonth: number;
  failedThisMonth: number;
  optinCount: number;
}

export function SmsStatsCard() {
  const [stats, setStats] = useState<SmsStats | null>(null);

  useEffect(() => {
    fetch("/api/admin/sms/stats")
      .then(r => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  if (!stats) return null;

  // Si aucun SMS envoyé et aucun client optin, masquer la carte (pas encore utilisé)
  if (stats.sentThisMonth === 0 && stats.optinCount === 0) return null;

  return (
    <motion.div {...pageEnter} className="bento-card p-4 space-y-3">
      <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>
        SMS ce mois-ci
      </p>
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col items-center rounded-xl py-3" style={{ background: "#F0FDF4" }}>
          <CheckCircle2 className="h-5 w-5 mb-1" style={{ color: "#22C55E" }} />
          <p className="text-lg font-black tabular-nums" style={{ color: "#1C1C1E" }}>{stats.sentThisMonth}</p>
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>Envoyés</p>
        </div>
        <div className="flex flex-col items-center rounded-xl py-3" style={{ background: stats.failedThisMonth > 0 ? "#FFF5F5" : "#F8F9FA" }}>
          <XCircle className="h-5 w-5 mb-1" style={{ color: stats.failedThisMonth > 0 ? "#FF3B30" : "#C7C7CC" }} />
          <p className="text-lg font-black tabular-nums" style={{ color: "#1C1C1E" }}>{stats.failedThisMonth}</p>
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>Échoués</p>
        </div>
        <div className="flex flex-col items-center rounded-xl py-3" style={{ background: "#EEF0FF" }}>
          <Users className="h-5 w-5 mb-1" style={{ color: "#5865F2" }} />
          <p className="text-lg font-black tabular-nums" style={{ color: "#1C1C1E" }}>{stats.optinCount}</p>
          <p className="text-[10px]" style={{ color: "#8E8E93" }}>Abonnés</p>
        </div>
      </div>
    </motion.div>
  );
}
