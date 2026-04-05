#!/usr/bin/env tsx
/**
 * scripts/provision-shop.ts
 *
 * Crée une nouvelle boutique : DB SQLite + migrations + enregistrement superadmin.
 *
 * Usage :
 *   DB_DIR=/var/data/shops \
 *   DB_SUPERADMIN_PATH=/var/data/superadmin.db \
 *   DB_KEY_FILE=/etc/recurrence/master.key \
 *   npx tsx scripts/provision-shop.ts \
 *     --name "Atelier Léa" \
 *     --slug "atelier-lea" \
 *     --email "lea@atelier.fr" \
 *     --type retail
 */

import path from "path";
import fs from "fs";
import { createHash, randomBytes } from "crypto";
import Database from "better-sqlite3";
import { runMigrations } from "../lib/db/migrate";
import { registerShop, getShopBySlug } from "../lib/db/superadmin";

const args     = process.argv.slice(2);
const get      = (flag: string) => args.includes(flag) ? args[args.indexOf(flag) + 1] : null;

const name     = get("--name");
const slug     = get("--slug");
const email    = get("--email");
const shopType = get("--type") ?? "retail";

if (!name || !slug) {
  console.error("Usage : npx tsx scripts/provision-shop.ts --name NOM --slug SLUG [--email EMAIL] [--type retail|grooming]");
  process.exit(1);
}

const DB_DIR = process.env.DB_DIR;
if (!DB_DIR)                         { console.error("❌  DB_DIR manquant");             process.exit(1); }
if (!process.env.DB_SUPERADMIN_PATH) { console.error("❌  DB_SUPERADMIN_PATH manquant"); process.exit(1); }
if (!process.env.DB_KEY_FILE && !process.env.DB_MASTER_SECRET) {
  console.error("❌  DB_KEY_FILE ou DB_MASTER_SECRET manquant"); process.exit(1);
}

// Vérifier que le slug est unique
const existing = getShopBySlug(slug);
if (existing) {
  console.error(`❌  Le slug "${slug}" est déjà utilisé par "${existing.name}"`);
  process.exit(1);
}

// Générer un shopId unique
const shopId  = createHash("md5").update(randomBytes(16).toString("base64")).digest("hex");
const dbPath  = path.join(DB_DIR, `${shopId}.db`);

console.log(`\n📦  Création de la boutique "${name}" (${shopId})`);
console.log(`    Fichier : ${dbPath}\n`);

// Créer la DB + migrations
fs.mkdirSync(DB_DIR, { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
runMigrations(db, shopId);
db.close();
console.log("✓  Migrations appliquées");

// Enregistrer dans superadmin.db
registerShop({
  id:               shopId,
  slug,
  name,
  admin_email:      email ?? null,
  db_path:          dbPath,
  active:           1,
  shop_type:        shopType,
  setup_paid:       0,
  plan_price_cents: 8900,
  plan_start_at:    null,
  notes:            null,
  loyalty_mode:     "visits",
  wallet_bg_color:  null, wallet_fg_color:      null, wallet_label_color:    null,
  wallet_logo_url:  null, wallet_strip_url:     null, wallet_logo_text:      null,
  wallet_tagline:   null, wallet_program_name:  null,
  email_header_bg_color: null, email_header_logo_url: null,
});
console.log("✓  Enregistré dans superadmin.db\n");

const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
console.log("╔══════════════════════════════════════════════════╗");
console.log("║  BOUTIQUE CRÉÉE                                  ║");
console.log("╚══════════════════════════════════════════════════╝");
console.log(`  Nom     : ${name}`);
console.log(`  Slug    : ${slug}`);
console.log(`  Shop ID : ${shopId}`);
console.log(`  Type    : ${shopType}`);
if (email) console.log(`  Email   : ${email}`);
if (appUrl) console.log(`  SG59    : ${appUrl}/supergestion59/shops/${shopId}`);
console.log("\n  Prochaine étape : créer le compte admin dans supergestion59\n");
