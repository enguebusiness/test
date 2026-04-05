#!/usr/bin/env tsx
/**
 * scripts/migrate-all.ts
 *
 * Applique les migrations manquantes sur toutes les DBs shops.
 * À lancer après chaque déploiement qui ajoute une migration.
 *
 * Usage :
 *   DB_DIR=/var/data/shops DB_MASTER_SECRET=xxx npx tsx scripts/migrate-all.ts
 *
 * Options :
 *   --shop <id>   Migrer un seul shop
 *   --dry-run     Afficher ce qui serait fait sans rien toucher
 *   --status      Afficher le statut des migrations sans les appliquer
 */

import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { runMigrations, getMigrationStatus } from "../lib/db/migrate";

// ─── Parse args ───────────────────────────────────────────────────────────────

const args      = process.argv.slice(2);
const shopArg   = args.includes("--shop")    ? args[args.indexOf("--shop") + 1]    : null;
const dryRun    = args.includes("--dry-run");
const statusOnly= args.includes("--status");

// ─── Config ───────────────────────────────────────────────────────────────────

const DB_DIR = process.env.DB_DIR;
if (!DB_DIR) { console.error("❌  DB_DIR non défini"); process.exit(1); }
if (!process.env.DB_MASTER_SECRET) { console.error("❌  DB_MASTER_SECRET non défini"); process.exit(1); }

// ─── Lister les shops ─────────────────────────────────────────────────────────

function allShopIds(): string[] {
  if (!fs.existsSync(DB_DIR!)) { console.error(`❌  Dossier introuvable : ${DB_DIR}`); process.exit(1); }
  return fs.readdirSync(DB_DIR!).filter(f => f.endsWith(".db")).map(f => f.slice(0, -3));
}

const shopIds = shopArg ? [shopArg] : allShopIds();

if (shopIds.length === 0) {
  console.log("ℹ️  Aucun fichier .db trouvé dans", DB_DIR);
  process.exit(0);
}

console.log(`\n📦  ${shopIds.length} shop(s) trouvé(s)\n`);

// ─── Appliquer / afficher ─────────────────────────────────────────────────────

let ok = 0, errors = 0;

for (const shopId of shopIds) {
  const dbPath = path.join(DB_DIR!, `${shopId}.db`);
  const db     = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  try {
    if (statusOnly) {
      const rows = getMigrationStatus(db);
      if (rows.length === 0) {
        console.log(`  ${shopId}  →  aucune migration appliquée`);
      } else {
        console.log(`  ${shopId}  →  v${rows.at(-1)!.version} (${rows.length} migrations)`);
        rows.forEach(r => console.log(`    ✓ ${String(r.version).padStart(3, "0")} ${r.name}  (${r.applied_at})`));
      }
    } else if (dryRun) {
      const before = getMigrationStatus(db).map(r => r.version);
      console.log(`  ${shopId}  →  versions déjà appliquées : [${before.join(", ") || "aucune"}]`);
    } else {
      runMigrations(db, shopId);
      ok++;
    }
  } catch (err) {
    console.error(`  ❌  ${shopId}  →  ${(err as Error).message}`);
    errors++;
  } finally {
    db.close();
  }
}

if (!statusOnly && !dryRun) {
  console.log(`\n✅  ${ok} shop(s) migré(s)${errors ? `  ❌  ${errors} erreur(s)` : ""}\n`);
  if (errors) process.exit(1);
}
