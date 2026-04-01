"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, CalendarDays, MoreHorizontal, Gift, Share2, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { SendMessageModal } from "@/components/SendMessageModal";
import { CustomerDeleteButton } from "./CustomerDeleteButton";

interface Props {
  customerId: string;
  customerName: string;
  petName?: string;
  referralCode: string | null;
  isAdmin: boolean;
}

export function GroomingCustomerActions({ customerId, customerName, petName, referralCode, isAdmin }: Props) {
  const [msgOpen, setMsgOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Primary: Envoyer un message */}
        <button
          onClick={() => setMsgOpen(true)}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all hover:opacity-90"
          style={{ background: "#5865F2", color: "#FFFFFF" }}
        >
          <MessageCircle className="h-4 w-4" />
          Envoyer un message
        </button>

        {/* Secondary: Planifier un RDV */}
        <Link
          href={`/admin/agenda?customerId=${customerId}`}
          className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all hover:opacity-90"
          style={{ background: "#F2F2F7", color: "#1C1C1E" }}
        >
          <CalendarDays className="h-4 w-4" />
          Planifier
        </Link>

        {/* Menu ··· */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
            style={{ color: "#8E8E93" }}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                <motion.div
                  className="absolute right-0 top-full mt-1 z-40 min-w-48 overflow-hidden rounded-2xl py-1 shadow-lg"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                  initial={{ opacity: 0, scale: 0.96, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -4 }}
                  transition={{ duration: 0.12 }}
                >
                  <Link
                    href={`/admin/custom-promos?customerId=${customerId}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors hover:bg-[#F2F2F7]"
                    style={{ color: "#1C1C1E" }}
                  >
                    <Gift className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
                    Bon sur-mesure
                  </Link>

                  {referralCode && (
                    <div className="flex items-center gap-2.5 px-4 py-2.5 text-sm" style={{ color: "#1C1C1E" }}>
                      <Share2 className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
                      <span>Code parrainage :</span>
                      <span className="font-mono font-bold" style={{ color: "#9333EA" }}>{referralCode}</span>
                    </div>
                  )}

                  {isAdmin && (
                    <>
                      <div className="my-1 mx-3 h-px" style={{ background: "#F2F2F7" }} />
                      <div className="px-1">
                        <CustomerDeleteButton customerId={customerId} customerName={customerName} />
                      </div>
                    </>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      <SendMessageModal
        customerId={customerId}
        customerName={customerName}
        petName={petName}
        templateHint="custom"
        open={msgOpen}
        onClose={() => setMsgOpen(false)}
      />
    </>
  );
}
