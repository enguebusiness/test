/**
 * Définition du planning de tous les cron jobs.
 *
 * Pour ajouter un nouveau job :
 *   1. Créer le fichier  app/api/cron/mon-job/route.ts
 *   2. Ajouter une entrée ici — c'est tout.
 *
 * Le runner (/api/cron/runner) est appelé chaque minute par UNE seule entrée crontab.
 * Il se charge d'appeler les bons endpoints au bon moment.
 *
 * Format du schedule :
 *   minute      : 0-59  | null = chaque minute
 *   hour        : 0-23  | null = chaque heure
 *   dayOfMonth  : 1-31  | null = chaque jour du mois
 *   month       : 1-12  | null = chaque mois
 *   dayOfWeek   : 0-6   | null = chaque jour (0 = dimanche)
 *
 * Tous les horaires sont en heure locale du serveur (Europe/Paris recommandé).
 */

export interface CronJob {
  /** Identifiant lisible, apparaît dans les logs */
  name: string;
  /** Chemin relatif à /api/cron/, sans slash initial */
  path: string;
  minute: number | null;
  hour: number | null;
  dayOfMonth: number | null;
  month: number | null;
  dayOfWeek: number | null;
}

export const SCHEDULE: CronJob[] = [
  // ── Horaire ──────────────────────────────────────────────────────────────
  {
    name: "scheduled-campaigns",
    path: "scheduled-campaigns",
    minute: 0,
    hour: null,        // toutes les heures pile
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Quotidien 9h ─────────────────────────────────────────────────────────
  {
    name: "appointment-reminders",
    path: "appointment-reminders",
    minute: 0,
    hour: 9,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Quotidien 10h — vague principale ─────────────────────────────────────
  {
    name: "grooming-reengagement",
    path: "grooming-reengagement",
    minute: 0,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "post-session-email",
    path: "post-session-email",
    minute: 5,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "consumable-reminder",
    path: "consumable-reminder",
    minute: 10,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "pet-birthday",
    path: "pet-birthday",
    minute: 15,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "breed-reminders",
    path: "breed-reminders",
    minute: 20,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "loyalty-milestone",
    path: "loyalty-milestone",
    minute: 25,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "reward-unlocked",
    path: "reward-unlocked",
    minute: 30,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Quotidien 10h — anniversaires et relance retail ──────────────────────
  {
    name: "customer-birthday",
    path: "customer-birthday",
    minute: 32,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "reengagement",
    path: "reengagement",
    minute: 33,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Quotidien 10h — automations fidélité retail ───────────────────────────
  {
    name: "offer-expiring",
    path: "offer-expiring",
    minute: 35,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "points-expiring",
    path: "points-expiring",
    minute: 40,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },
  {
    name: "tier-almost",
    path: "tier-almost",
    minute: 45,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Quotidien 10h50 — file d'attente emails ──────────────────────────────
  {
    name: "process-email-queue",
    path: "process-email-queue",
    minute: 50,
    hour: 10,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Mensuel ───────────────────────────────────────────────────────────────
  {
    name: "monthly-report",
    path: "monthly-report",
    minute: 0,
    hour: 8,
    dayOfMonth: 1,     // le 1er de chaque mois
    month: null,
    dayOfWeek: null,
  },

  // ── Quotidien 9h05 — alertes planning campagnes ──────────────────────────────
  {
    name: "campaign-alerts",
    path: "campaign-alerts",
    minute: 5,
    hour: 9,
    dayOfMonth: null,
    month: null,
    dayOfWeek: null,
  },

  // ── Hebdomadaire ──────────────────────────────────────────────────────────
  {
    name: "pos-sync",
    path: "pos-sync",
    minute: 0,
    hour: 3,
    dayOfMonth: null,
    month: null,
    dayOfWeek: 0,      // dimanche
  },
  {
    name: "purge-logs",
    path: "purge-logs",
    minute: 0,
    hour: 2,
    dayOfMonth: null,
    month: null,
    dayOfWeek: 1,      // lundi
  },
];

/** Vérifie si un job doit être lancé à l'instant donné */
export function shouldRun(job: CronJob, now: Date): boolean {
  if (job.minute     !== null && job.minute     !== now.getMinutes())   return false;
  if (job.hour       !== null && job.hour       !== now.getHours())     return false;
  if (job.dayOfMonth !== null && job.dayOfMonth !== now.getDate())      return false;
  if (job.month      !== null && job.month      !== now.getMonth() + 1) return false;
  if (job.dayOfWeek  !== null && job.dayOfWeek  !== now.getDay())       return false;
  return true;
}
