"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props { flagId: string; shopId?: string; enabled: boolean }

export function FlagToggle({ flagId, shopId, enabled: initial }: Props) {
  const [enabled, setEnabled] = useState(initial);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const toggle = async () => {
    setLoading(true);
    const next = !enabled;
    setEnabled(next); // optimistic
    try {
      const res = await fetch("/api/supergestion59/flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flagId, shopId, enabled: next }),
      });
      if (!res.ok) {
        setEnabled(!next); // rollback
      } else {
        router.refresh();
      }
    } catch {
      setEnabled(!next);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
        enabled ? "bg-indigo-600" : "bg-gray-700"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          enabled ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}
