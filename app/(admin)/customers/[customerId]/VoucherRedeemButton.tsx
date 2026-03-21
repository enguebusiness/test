"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VoucherRedeemButton({ voucherId }: { voucherId: string }) {
  const [confirm, setConfirm] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleRedeem = () => {
    startTransition(async () => {
      const res = await fetch("/api/vouchers/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voucherId }),
      });

      if (res.ok) {
        router.refresh();
      }
    });
  };

  if (confirm) {
    return (
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
          Annuler
        </Button>
        <Button size="sm" variant="danger" loading={isPending} onClick={handleRedeem}>
          Confirmer
        </Button>
      </div>
    );
  }

  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => setConfirm(true)}
      className="flex items-center gap-1.5"
    >
      <Check className="h-3.5 w-3.5" />
      Utiliser
    </Button>
  );
}
