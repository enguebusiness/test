import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { CalendarDays, TrendingUp, TrendingDown, Minus, Users, AlertTriangle, Clock, Euro } from "lucide-react";

// ─── Design tokens ────────────────────────────────────────────────────────────
const T = {
  bg:        "#F2F2F7",
  surface:   "#FFFFFF",
  border:    "#E5E5EA",
  text:      "#1C1C1E",
  textSec:   "#48484A",
  textTer:   "#8E8E93",
  textQ:     "#AEAEB2",
  accent:    "#5865F2",
  accentL:   "#EEF0FF",
  radius:    "24px",
  radiusSm:  "12px",
};

// Retourne le timestamp UTC correspondant à minuit heure Paris pour un jour donné.
// Gère automatiquement le changement d'heure (DST) via Intl.
function parisMidnightUTC(year: number, month: number, day: number): Date {
  // Date.UTC gère le débordement des jours/mois automatiquement (ex : jour 37 → mois suivant)
  const utcMidnight = new Date(Date.UTC(year, month - 1, day));
  // Heure parisienne quand UTC = minuit ce jour-là (ex : 1h en hiver, 2h en été)
  const parisHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Paris", hour: "numeric", hour12: false,
    }).format(utcMidnight)
  );
  return new Date(utcMidnight.getTime() - parisHour * 3_600_000);
}

function KpiCard({ label, value, sub, trend, icon }: {
  label: string; value: string | number; sub?: string;
  trend?: "up" | "down" | "neutral"; icon: React.ReactNode;
}) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendColor = trend === "up" ? "#34C759" : trend === "down" ? "#FF3B30" : T.textQ;
  return (
    <div className="bento-card p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>{label}</p>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: T.accentL }}>
          <span style={{ color: T.accent }}>{icon}</span>
        </div>
      </div>
      <p className="text-3xl font-black tabular-nums leading-none" style={{ color: T.text }}>{value}</p>
      {sub && (
        <div className="mt-2 flex items-center gap-1">
          {trend && <TrendIcon className="h-3 w-3 shrink-0" style={{ color: trendColor }} />}
          <p className="text-[11px] leading-tight" style={{ color: trend ? trendColor : T.textQ }}>{sub}</p>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export async function GroomingDashboard() {
  const shopId = await getShopId();
  if (!shopId) return null;
  const admin = getSupabaseAdminClient();

  const nowUTC = new Date();

  // Récupère l'année / mois / jour courants en heure Paris (gère DST)
  const parisYMD = new Intl.DateTimeFormat("sv", { timeZone: "Europe/Paris" }).format(nowUTC);
  const [py, pm, pd] = parisYMD.split("-").map(Number); // pm : 1-indexé

  // Jour de la semaine Paris (0=Dim) — calculé au midi Paris pour éviter les ambiguïtés DST
  const parisNoon    = new Date(parisMidnightUTC(py, pm, pd).getTime() + 12 * 3_600_000);
  const parisWeekday = parisNoon.getUTCDay();
  const mondayOffset = parisWeekday === 0 ? -6 : 1 - parisWeekday;

  const todayStart     = parisMidnightUTC(py, pm, pd).toISOString();
  const todayEnd       = parisMidnightUTC(py, pm, pd + 1).toISOString();
  const thisMonthStart = parisMidnightUTC(py, pm, 1).toISOString();
  const nextMonthStart = parisMidnightUTC(py, pm + 1, 1).toISOString();
  const lastMonthStart = parisMidnightUTC(py, pm - 1, 1).toISOString();
  const thisWeekStart  = parisMidnightUTC(py, pm, pd + mondayOffset).toISOString();
  const nextWeekStart  = parisMidnightUTC(py, pm, pd + mondayOffset + 7).toISOString();
  const churnThreshold = new Date(nowUTC.getTime() - 49 * 86_400_000).toISOString();
  const now            = parisNoon; // pour l'affichage de la date du jour

  const [
    rdvThisMonthRes,
    rdvLastMonthRes,
    rdvThisWeekRes,
    todayApptRes,
    churnPetsRes,
    newCustomersRes,
    revenueThisMonthRes,
    revenueLastMonthRes,
  ] = await Promise.all([
    // RDV ce mois
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).not("status", "in", '("cancelled")')
      .gte("starts_at", thisMonthStart).lt("starts_at", nextMonthStart),
    // RDV mois dernier
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).not("status", "in", '("cancelled")')
      .gte("starts_at", lastMonthStart).lt("starts_at", thisMonthStart),
    // RDV cette semaine (lundi → dimanche)
    admin.from("appointments").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).not("status", "in", '("cancelled")')
      .gte("starts_at", thisWeekStart).lt("starts_at", nextWeekStart),
    // RDV du jour
    admin.from("appointments")
      .select("id, starts_at, ends_at, service, status, customer:customers(first_name, last_name), pet:pets(name)")
      .eq("shop_id", shopId)
      .not("status", "in", '("cancelled")')
      .gte("starts_at", todayStart)
      .lt("starts_at", todayEnd)
      .order("starts_at"),
    // Chiens à risque de churn (pas vus depuis > 63 jours, pas de RDV futur)
    admin.from("customers")
      .select("id, first_name, last_name, last_visit_at")
      .eq("shop_id", shopId)
      .not("last_visit_at", "is", null)
      .lt("last_visit_at", churnThreshold)
      .order("last_visit_at", { ascending: true })
      .limit(10),
    // Nouveaux clients ce mois
    admin.from("customers").select("id", { count: "exact", head: true })
      .eq("shop_id", shopId).gte("created_at", thisMonthStart),
    // CA ce mois (séances terminées avec prix)
    admin.from("appointments").select("price_cents")
      .eq("shop_id", shopId).in("status", ["completed", "done", "ready"])
      .not("price_cents", "is", null)
      .gte("starts_at", thisMonthStart).lt("starts_at", nextMonthStart),
    // CA mois dernier
    admin.from("appointments").select("price_cents")
      .eq("shop_id", shopId).in("status", ["completed", "done", "ready"])
      .not("price_cents", "is", null)
      .gte("starts_at", lastMonthStart).lt("starts_at", thisMonthStart),
  ]);

  const rdvThisMonth  = rdvThisMonthRes.count ?? 0;
  const rdvLastMonth  = rdvLastMonthRes.count ?? 0;
  const rdvThisWeek   = rdvThisWeekRes.count ?? 0;
  const newCustomers  = newCustomersRes.count ?? 0;
  const todayAppts    = (todayApptRes.data ?? []) as any[];
  const churnCustomers = (churnPetsRes.data ?? []) as any[];

  const caThisMonth  = ((revenueThisMonthRes.data ?? []) as any[]).reduce((s, r) => s + (r.price_cents ?? 0), 0);
  const caLastMonth  = ((revenueLastMonthRes.data ?? []) as any[]).reduce((s, r) => s + (r.price_cents ?? 0), 0);
  const caFormatted  = (caThisMonth / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const caTrend      = caLastMonth === 0 ? "neutral" : caThisMonth > caLastMonth ? "up" : caThisMonth < caLastMonth ? "down" : "neutral";
  const caDiff       = caLastMonth > 0
    ? `${caThisMonth > caLastMonth ? "+" : ""}${Math.round((caThisMonth - caLastMonth) / 100)} € vs mois dernier`
    : caThisMonth > 0 ? "Premier mois de données" : "Ajoutez le prix à chaque séance";

  const rdvTrend = rdvLastMonth === 0 ? "neutral"
    : rdvThisMonth > rdvLastMonth ? "up"
    : rdvThisMonth < rdvLastMonth ? "down"
    : "neutral";
  const rdvDiff = rdvLastMonth > 0
    ? `${rdvThisMonth > rdvLastMonth ? "+" : ""}${rdvThisMonth - rdvLastMonth} vs mois dernier`
    : "vs mois dernier";

  const SERVICES: Record<string, string> = {
    toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
    bain_seul: "Bain seul", coupe_seule: "Coupe seule",
    griffes: "Griffes", autre: "Prestation",
  };

  const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
    scheduled:   { bg: "#EEF0FF", color: "#5865F2", label: "Prévu"     },
    confirmed:   { bg: "#E8FAF0", color: "#34C759", label: "Confirmé"  },
    arrived:     { bg: "#FFF3E0", color: "#FF9500", label: "Arrivé"    },
    in_progress: { bg: "#EEF0FF", color: "#5865F2", label: "En cours"  },
    ready:       { bg: "#E8FAF0", color: "#34C759", label: "Prêt"      },
    completed:   { bg: "#E8FAF0", color: "#34C759", label: "Terminé"   },
    done:        { bg: "#F2F2F7", color: "#8E8E93", label: "Terminé"   },
    no_show:     { bg: "#FFE5E5", color: "#FF3B30", label: "Absent"    },
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-black" style={{ color: T.text, letterSpacing: "-0.02em" }}>Tableau de bord</h1>
        <p className="text-sm mt-0.5" style={{ color: T.textTer }}>
          {nowUTC.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      {/* Planning du jour — hero */}
      <div className="bento-card p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textTer }}>
            Planning aujourd'hui
          </p>
          <span className="text-xs font-bold tabular-nums" style={{ color: T.accent }}>
            {todayAppts.length} RDV
          </span>
        </div>
        {todayAppts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <CalendarDays className="h-8 w-8" style={{ color: T.border }} />
            <p className="text-sm" style={{ color: T.textQ }}>Aucun rendez-vous aujourd'hui</p>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {todayAppts.map((appt) => {
              const statusStyle = STATUS_STYLE[appt.status] ?? STATUS_STYLE.scheduled;
              const time = new Date(appt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
              const name = [appt.customer?.first_name, appt.customer?.last_name].filter(Boolean).join(" ") || "Client";
              return (
                <div key={appt.id} className="flex items-center gap-3 rounded-2xl px-3 py-2.5" style={{ background: T.bg }}>
                  <span className="text-sm font-black tabular-nums w-12 shrink-0" style={{ color: T.accent }}>{time}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>{name}</p>
                    {appt.pet?.name && (
                      <p className="text-xs truncate" style={{ color: T.textTer }}>
                        🐾 {appt.pet.name}{appt.service ? ` · ${SERVICES[appt.service] ?? appt.service}` : ""}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                    {statusStyle.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* KPIs — secondaires */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard
          label="CA ce mois" value={caThisMonth > 0 ? caFormatted : "—"}
          sub={caDiff} trend={caTrend as "up" | "down" | "neutral"}
          icon={<Euro className="h-4 w-4" />}
        />
        <KpiCard
          label="RDV ce mois" value={rdvThisMonth}
          sub={rdvDiff} trend={rdvTrend as "up" | "down" | "neutral"}
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <KpiCard
          label="RDV cette semaine" value={rdvThisWeek}
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiCard
          label="Nouveaux clients" value={newCustomers}
          sub="ce mois-ci"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="À relancer" value={churnCustomers.length}
          sub="absents depuis 9+ semaines"
          trend={churnCustomers.length > 0 ? "down" : "neutral"}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </div>

      {/* Clients à relancer */}
      <div className="bento-card p-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: T.textTer }}>
          Clients à relancer
        </p>
        {churnCustomers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <TrendingUp className="h-8 w-8" style={{ color: "#34C759" }} />
            <p className="text-sm" style={{ color: T.textQ }}>Tout le monde est à jour !</p>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {churnCustomers.map((c: any) => {
              const daysAgo = Math.floor((Date.now() - new Date(c.last_visit_at).getTime()) / 86_400_000);
              return (
                <div key={c.id} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ background: T.bg }}>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: T.text }}>
                      {[c.first_name, c.last_name].filter(Boolean).join(" ") || "Client"}
                    </p>
                  </div>
                  <span className="shrink-0 ml-2 text-xs font-bold rounded-full px-2 py-0.5" style={{ background: "#FFE5E5", color: "#FF3B30" }}>
                    {daysAgo}j
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
