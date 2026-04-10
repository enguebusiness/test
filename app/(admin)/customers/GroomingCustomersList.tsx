"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";
import { MessageSquare, Gift, CalendarDays, Search, ChevronRight, PawPrint, PartyPopper } from "lucide-react";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { CustomersListWithFilter } from "./CustomersListWithFilter";
import { SendMessageModal } from "@/components/SendMessageModal";

interface TodayAppt {
  customerId: string;
  customerName: string;
  petName: string | null;
  time: string;
  status: string;
  appointmentId: string;
}

interface RecallCustomer {
  customerId: string;
  customerName: string;
  petName: string | null;
  lastAppt: string;
  weeksAgo: number;
}

interface BirthdayPet {
  customerId: string;
  customerName: string;
  petName: string;
  birthDate: string;
  daysUntil: number;
}

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number | null;
  opted_in: boolean;
  created_at: string;
  unsubscribed_at: string | null;
  last_visit_at: string | null;
}

interface Props {
  todayAppts: TodayAppt[];
  recallCustomers: RecallCustomer[];
  birthdayPets: BirthdayPet[];
  allCustomers: Customer[];
}

type Tab = "today" | "recall" | "birthdays" | "all";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  scheduled:   { label: "Attendu",  color: "#8E8E93", bg: "#F2F2F7" },
  arrived:     { label: "Arrivé",   color: "#FF9500", bg: "#FFF3E0" },
  in_progress: { label: "En cours", color: "#5865F2", bg: "#EEF0FF" },
  ready:       { label: "Prêt",     color: "#34C759", bg: "#E8F8EE" },
  completed:   { label: "Terminé",  color: "#34C759", bg: "#E8F8EE" },
};

function SectionHeader({ children, count }: { children: React.ReactNode; count: number }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "#8E8E93" }}>
        {children}
      </p>
      {count > 0 && (
        <span className="text-[10px] font-semibold" style={{ color: "#AEAEB2" }}>
          {count}
        </span>
      )}
    </div>
  );
}

export function GroomingCustomersList({ todayAppts, recallCustomers, birthdayPets, allCustomers }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("today");
  const [msgModal, setMsgModal] = useState<{ customerId: string; customerName: string; petName?: string; template: "reengagement" | "anniversary_pet" | "custom" } | null>(null);

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "today",     label: "Aujourd'hui", count: todayAppts.length > 0 ? todayAppts.length : undefined },
    { key: "recall",    label: "À rappeler",  count: recallCustomers.length > 0 ? recallCustomers.length : undefined },
    { key: "birthdays", label: "Anniversaires", count: birthdayPets.length > 0 ? birthdayPets.length : undefined },
    { key: "all",       label: "Toutes" },
  ];

  return (
    <>
      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
        {tabs.map(({ key, label, count }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold transition-all"
            style={activeTab === key
              ? { background: "#5865F2", color: "#FFFFFF" }
              : { background: "#F2F2F7", color: "#8E8E93" }
            }
          >
            {label}
            {count !== undefined && (
              <span
                className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold"
                style={activeTab === key
                  ? { background: "rgba(255,255,255,0.25)", color: "#FFFFFF" }
                  : { background: "#E5E5EA", color: "#8E8E93" }
                }
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Today */}
      {activeTab === "today" && (
        <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-2">
          {todayAppts.length === 0 ? (
            <div className="rounded-2xl p-8 text-center" style={{ background: "#F2F2F7" }}>
              <p className="text-sm font-semibold" style={{ color: "#8E8E93" }}>Aucun RDV aujourd'hui</p>
            </div>
          ) : (
            todayAppts.map((a) => {
              const st = STATUS_CONFIG[a.status] ?? STATUS_CONFIG.scheduled;
              return (
                <motion.div key={a.appointmentId} variants={listItem}>
                  <Link
                    href={`/admin/customers/${a.customerId}`}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 transition-all hover:shadow-sm"
                    style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                      style={{ background: "#EEF0FF", color: "#5865F2" }}
                    >
                      {a.customerName[0]?.toUpperCase() ?? "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>{a.customerName}</p>
                      <p className="text-xs" style={{ color: "#8E8E93" }}>
                        {a.time}{a.petName ? ` · ${a.petName}` : ""}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{ background: st.bg, color: st.color }}
                    >
                      {st.label}
                    </span>
                  </Link>
                </motion.div>
              );
            })
          )}
        </motion.div>
      )}

      {/* Recall */}
      {activeTab === "recall" && (
        <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-2">
          {recallCustomers.length === 0 ? (
            <div className="rounded-2xl p-8 text-center" style={{ background: "#F2F2F7" }}>
              <p className="flex items-center justify-center gap-1.5 text-sm font-semibold" style={{ color: "#34C759" }}><PartyPopper className="h-4 w-4" /> Aucune cliente à rappeler</p>
              <p className="mt-1 text-xs" style={{ color: "#8E8E93" }}>Toutes vos clientes sont revenues récemment.</p>
            </div>
          ) : (
            recallCustomers.map((c) => (
              <motion.div key={c.customerId} variants={listItem}>
                <div
                  className="flex items-center gap-3 rounded-2xl px-4 py-3"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                >
                  <Link href={`/admin/customers/${c.customerId}`} className="flex flex-1 items-center gap-3 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                      style={{ background: "#FFF3E0", color: "#FF9500" }}
                    >
                      {c.customerName[0]?.toUpperCase() ?? "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>{c.customerName}</p>
                      <p className="text-xs" style={{ color: "#8E8E93" }}>
                        {c.petName ? `${c.petName} · ` : ""}absent{c.weeksAgo > 0 ? ` depuis ${c.weeksAgo} sem.` : ""}
                      </p>
                    </div>
                  </Link>
                  <button
                    onClick={() => setMsgModal({ customerId: c.customerId, customerName: c.customerName, petName: c.petName ?? undefined, template: "reengagement" })}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-all hover:opacity-80"
                    style={{ background: "#EEF0FF", color: "#5865F2" }}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Message
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </motion.div>
      )}

      {/* Birthdays */}
      {activeTab === "birthdays" && (
        <motion.div variants={listContainer} initial="hidden" animate="show" className="space-y-2">
          {birthdayPets.length === 0 ? (
            <div className="rounded-2xl p-8 text-center" style={{ background: "#F2F2F7" }}>
              <p className="text-sm font-semibold" style={{ color: "#8E8E93" }}>Aucun anniversaire cette semaine</p>
            </div>
          ) : (
            birthdayPets.map((p) => (
              <motion.div key={`${p.customerId}-${p.petName}`} variants={listItem}>
                <div
                  className="flex items-center gap-3 rounded-2xl px-4 py-3"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                >
                  <Link href={`/admin/customers/${p.customerId}`} className="flex flex-1 items-center gap-3 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{ background: "#FEF3C7" }}
                    >
                      <PawPrint className="h-4 w-4" style={{ color: "#D97706" }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" style={{ color: "#1C1C1E" }}>{p.customerName}</p>
                      <p className="text-xs" style={{ color: "#8E8E93" }}>
                        {p.petName} · {p.daysUntil === 0 ? "aujourd'hui !" : `dans ${p.daysUntil} jour${p.daysUntil > 1 ? "s" : ""}`}
                      </p>
                    </div>
                  </Link>
                  <button
                    onClick={() => setMsgModal({ customerId: p.customerId, customerName: p.customerName, petName: p.petName, template: "anniversary_pet" })}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-all hover:opacity-80"
                    style={{ background: "#FEF9C3", color: "#92400E" }}
                  >
                    <Gift className="h-3.5 w-3.5" />
                    Cadeau
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </motion.div>
      )}

      {/* All */}
      {activeTab === "all" && (
        <CustomersListWithFilter customers={allCustomers} />
      )}

      {/* Send message modal */}
      {msgModal && (
        <SendMessageModal
          customerId={msgModal.customerId}
          customerName={msgModal.customerName}
          petName={msgModal.petName}
          templateHint={msgModal.template}
          open={true}
          onClose={() => setMsgModal(null)}
        />
      )}
    </>
  );
}
