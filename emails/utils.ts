/**
 * Convertit une URL relative (/api/image/...) en URL absolue pour les emails.
 * Les clients email (Gmail, Outlook) ne peuvent pas résoudre les URLs relatives.
 */
export function absoluteUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://hooklab.eu";
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}
