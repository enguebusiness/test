export const PARIS_TZ = "Europe/Paris";

/** Returns { year, month (1-12), day } in Paris timezone */
export function parisYMD(d = new Date()): { year: number; month: number; day: number } {
  // "sv" locale gives "YYYY-MM-DD" — safe, unambiguous
  const s = new Intl.DateTimeFormat("sv", { timeZone: PARIS_TZ }).format(d);
  const [year, month, day] = s.split("-").map(Number);
  return { year, month, day };
}

/**
 * Returns the UTC Date for midnight (00:00:00.000) on a given calendar day
 * in the Paris timezone, handling DST automatically.
 */
export function parisMidnight(year: number, month: number, day: number): Date {
  // Probe the Paris UTC offset at noon UTC on this date (noon is always safe w.r.t. DST)
  const noonUTC = new Date(Date.UTC(year, month - 1, day, 12));
  const parisNoonStr = noonUTC.toLocaleTimeString("en-US", {
    timeZone: PARIS_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parisNoonH = parseInt(parisNoonStr, 10); // 13 in CET (UTC+1), 14 in CEST (UTC+2)
  const offsetH = parisNoonH - 12;
  return new Date(Date.UTC(year, month - 1, day) - offsetH * 3_600_000);
}
