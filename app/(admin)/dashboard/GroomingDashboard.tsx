import { getAdminSession } from "@/lib/session";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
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
  const session = await getAdminSession();
  if (!session) return null;
  const { shopId } = session;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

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

  const rdvThisMonth  = (db.prepare("SELECT COUNT(*) as n FROM appointments WHERE shop_id = ? AND status != 'cancelled' AND starts_at >= ? AND starts_at < ?").get(shopId, thisMonthStart, nextMonthStart) as any).n as number;
  const rdvLastMonth  = (db.prepare("SELECT COUNT(*) as n FROM appointments WHERE shop_id = ? AND status != 'cancelled' AND starts_at >= ? AND starts_at < ?").get(shopId, lastMonthStart, thisMonthStart) as any).n as number;
  const rdvThisWeek   = (db.prepare("SELECT COUNT(*) as n FROM appointments WHERE shop_id = ? AND status != 'cancelled' AND starts_at >= ? AND starts_at < ?").get(shopId, thisWeekStart, nextWeekStart) as any).n as number;
  const newCustomers  = (db.prepare("SELECT COUNT(*) as n FROM customers WHERE shop_id = ? AND created_at >= ?").get(shopId, thisMonthStart) as any).n as number;

  const todayApptRaw = db.prepare(`
    SELECT a.id, a.starts_at, a.ends_at, a.service, a.status,
           c.first_name as c_first_name, c.last_name as c_last_name,
           p.name as p_name
    FROM appointments a
    LEFT JOIN customers c ON c.id = a.customer_id
    LEFT JOIN pets p ON p.id = a.pet_id
    WHERE a.shop_id = ? AND a.status != 'cancelled'
      AND a.starts_at >= ? AND a.starts_at < ?
    ORDER BY a.starts_at
  `).all(shopId, todayStart, todayEnd) as any[];

  const todayAppts = todayApptRaw.map(r => {
    const dec = r.c_first_name ? decryptRow({ first_name: r.c_first_name, last_name: r.c_last_name }, key, ["first_name", "last_name"] as any) : null;
    return {
      id: r.id, starts_at: r.starts_at, ends_at: r.ends_at, service: r.service, status: r.status,
      customer: dec ? { first_name: dec.first_name, last_name: dec.last_name } : null,
      pet: r.p_name ? { name: r.p_name } : null,
    };
  });

  const churnRaw = db.prepare(`
    SELECT id, first_name, last_name, last_visit_at
    FROM customers WHERE shop_id = ? AND last_visit_at IS NOT NULL AND last_visit_at < ?
    ORDER BY last_visit_at ASC LIMIT 10
  `).all(shopId, churnThreshold) as any[];

  const churnCustomers = churnRaw.map(r =>
    decryptRow(r, key, ["first_name", "last_name"] as any)
  );

  const revenueThisMonthRows = db.prepare(`
    SELECT price_cents FROM appointments
    WHERE shop_id = ? AND status IN ('completed','done','ready') AND price_cents IS NOT NULL
      AND starts_at >= ? AND starts_at < ?
  `).all(shopId, thisMonthStart, nextMonthStart) as any[];

  const revenueLastMonthRows = db.prepare(`
    SELECT price_cents FROM appointments
    WHERE shop_id = ? AND status IN ('completed','done','ready') AND price_cents IS NOT NULL
      AND starts_at >= ? AND starts_at < ?
  `).all(shopId, lastMonthStart, thisMonthStart) as any[];

  const caThisMonth  = revenueThisMonthRows.reduce((s: number, r: any) => s + (r.price_cents ?? 0), 0);
  const caLastMonth  = revenueLastMonthRows.reduce((s: number, r: any) => s + (r.price_cents ?? 0), 0);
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
