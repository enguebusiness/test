#!/usr/bin/env tsx
/**
 * scripts/init-superadmin.ts
 *
 * À lancer UNE SEULE FOIS sur le VPS pour créer ton compte supergestion59.
 *
 * Usage :
 *   DB_SUPERADMIN_PATH=/var/data/superadmin.db \
 *   DB_KEY_FILE=/etc/recurrence/master.key \
 *   npx tsx scripts/init-superadmin.ts \
 *     --email toi@hooklab.eu \
 *     --password "MonMdpFort1!"
 */

import { initSuperadmin } from "../lib/db/superadmin";
import { validatePassword } from "../lib/db/auth";

const args     = process.argv.slice(2);
const email    = args.includes("--email")    ? args[args.indexOf("--email") + 1]    : null;
const password = args.includes("--password") ? args[args.indexOf("--password") + 1] : null;

if (!email || !password) {
  console.error("Usage : npx tsx scripts/init-superadmin.ts --email EMAIL --password MDP");
  process.exit(1);
}

if (!process.env.DB_SUPERADMIN_PATH) { console.error("❌  DB_SUPERADMIN_PATH manquant"); process.exit(1); }
if (!process.env.DB_KEY_FILE && !process.env.DB_MASTER_SECRET) {
  console.error("❌  DB_KEY_FILE (prod) ou DB_MASTER_SECRET (dev) manquant"); process.exit(1);
}

// Valider le mot de passe
const strength = validatePassword(password);
if (!strength.ok) {
  console.error("❌  Mot de passe insuffisant :");
  strength.errors.forEach(e => console.error(`    · ${e}`));
  process.exit(1);
}

async function main() {
  const result = await initSuperadmin(email!, password!);

  console.log("\n╔══════════════════════════════════════════════════════╗");
  console.log("║  SUPERADMIN INITIALISÉ — SAUVEGARDE OBLIGATOIRE     ║");
  console.log("╚══════════════════════════════════════════════════════╝\n");

  console.log("── 1. Scanner ce QR dans Google Authenticator / Authy ──\n");
  console.log(`   ${result.otpauthUri}\n`);
  console.log("   (copiez l'URI dans https://qrcode.tec-it.com pour générer le QR)\n");

  console.log("── 2. Codes de secours (si changement d'ordinateur) ────\n");
  console.log("   ⚠️  COPIEZ CES CODES MAINTENANT — ils ne s'afficheront plus jamais\n");
  result.recoveryCodes.forEach((code, i) => {
    console.log(`   ${String(i + 1).padStart(2, " ")}. ${code}`);
  });
  console.log("\n   Sauvegardez-les dans votre gestionnaire de mots de passe.\n");

  console.log("── 3. Connectez-vous sur /sg-login ─────────────────────\n");
  console.log(`   Email    : ${email}`);
  console.log(`   Le TOTP sera demandé à chaque connexion.\n`);

  console.log("✅  Terminé.\n");
}

main().catch(err => {
  console.error("❌ ", (err as Error).message);
  process.exit(1);
});
