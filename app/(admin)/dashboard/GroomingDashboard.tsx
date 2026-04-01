import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { GroomingDashboardClient } from "./GroomingDashboardClient";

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

  const dateLabel = nowUTC.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <GroomingDashboardClient
      todayAppts={todayAppts}
      kpis={{
        caFormatted,
        caDiff,
        caTrend: caTrend as "up" | "down" | "neutral",
        rdvThisMonth,
        rdvDiff,
        rdvTrend: rdvTrend as "up" | "down" | "neutral",
        rdvThisWeek,
        newCustomers,
        churnCount: churnCustomers.length,
        caThisMonth,
      }}
      churnCustomers={churnCustomers}
      dateLabel={dateLabel}
      constants={{ SERVICES, STATUS_STYLE }}
    />
  );
}
