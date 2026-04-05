/**
 * Vérifie que les variables d'environnement critiques sont configurées.
 * Appelé au démarrage depuis les routes sensibles.
 */
const REQUIRED_SECRETS = [
  "OPTIN_SECRET",
  "CRON_SECRET",
] as const;

export function assertEnv(): void {
  const missing = REQUIRED_SECRETS.filter(k => !process.env[k]);
  if (missing.length > 0) {
    throw new Error(`Variables d'environnement manquantes : ${missing.join(", ")}`);
  }
}
