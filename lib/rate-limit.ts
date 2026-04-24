/**
 * Rate limiter sliding window — en mémoire (Map).
 * Adapté à un serveur persistent (pas serverless).
 * Pour un environnement multi-process, remplacer par Redis ou la table rate_limit_buckets.
 *
 * 100 boutiques × 2000 clients → charge totalement gérable en mémoire.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

/** Nettoie les buckets expirés toutes les 5 minutes. */
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets.entries()) {
    bucket.timestamps = bucket.timestamps.filter(t => now - t < 60 * 60_000); // max 1h
    if (bucket.timestamps.length === 0) buckets.delete(key);
  }
}, 5 * 60_000).unref();

export function checkRateLimit(
  key:      string,
  limit:    number,
  windowMs: number,
): { allowed: boolean; remaining: number } {
  const now    = Date.now();
  const cutoff = now - windowMs;

  let bucket = buckets.get(key);
  if (!bucket) { bucket = { timestamps: [] }; buckets.set(key, bucket); }

  // Nettoyer les entrées hors fenêtre
  bucket.timestamps = bucket.timestamps.filter(t => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    return { allowed: false, remaining: 0 };
  }

  bucket.timestamps.push(now);
  return { allowed: true, remaining: limit - bucket.timestamps.length };
}

/** Enregistrement client : max 20 nouveaux comptes par boutique par heure. */
export function rateLimitRegister(shopId: string) {
  return checkRateLimit(`register:${shopId}`, 20, 60 * 60_000);
}

/** Approbation de suppression : max 5 suppressions par boutique par 10 min. */
export function rateLimitDeletionApprove(shopId: string) {
  return checkRateLimit(`delete-approve:${shopId}`, 5, 10 * 60_000);
}
