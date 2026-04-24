/**
 * Normalise un numéro de téléphone français vers le format E.164 (+33XXXXXXXXX).
 * Retourne null si le numéro ne peut pas être reconnu.
 */
export function normalizePhoneFR(raw: string): string | null {
  if (!raw) return null;
  // Supprimer espaces, tirets, points, parenthèses
  const cleaned = raw.replace(/[\s\-.()\u00a0]/g, "");

  // Déjà en E.164 international FR
  if (/^\+33[67]\d{8}$/.test(cleaned)) return cleaned;

  // Préfixe international sans + : 0033…
  if (/^0033[67]\d{8}$/.test(cleaned)) return "+33" + cleaned.slice(4);

  // Format local français : 06/07 + 8 chiffres
  if (/^0[67]\d{8}$/.test(cleaned)) return "+33" + cleaned.slice(1);

  return null;
}
