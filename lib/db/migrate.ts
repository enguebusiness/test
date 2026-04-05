/**
 * Système de migrations versionnées pour SQLite.
 *
 * Chaque migration est un fichier SQL dans /migrations/
 * nommé : 001_description.sql, 002_description.sql, ...
 *
 * Chaque DB maintient sa propre table `schema_migrations` qui liste
 * les versions déjà appliquées. Les migrations sont appliquées dans l'ordre,
 * dans une transaction atomique (tout passe ou rien ne passe).
 */

import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const MIGRATIONS_DIR = path.join(process.cwd(), "migrations");

interface Migration {
  version: number;
  name:    string;
  sql:     string;
}

/** Charge toutes les migrations depuis /migrations/*.sql, triées par version. */
function loadMigrations(): Migration[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];

  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter(f => /^\d{3}_.*\.sql$/.test(f))
    .sort()
    .map(filename => {
      const match = filename.match(/^(\d{3})_(.+)\.sql$/);
      if (!match) throw new Error(`Nom de migration invalide : ${filename}`);
      return {
        version: parseInt(match[1], 10),
        name:    match[2],
        sql:     fs.readFileSync(path.join(MIGRATIONS_DIR, filename), "utf8"),
      };
    });
}

/**
 * Applique les migrations manquantes à une DB.
 * Appelé automatiquement à l'ouverture de chaque connexion.
 */
export function runMigrations(db: Database.Database, shopId: string): void {
  // Table de suivi des migrations
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    INTEGER PRIMARY KEY,
      name       TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
  `);

  const applied = new Set<number>(
    (db.prepare("SELECT version FROM schema_migrations").all() as { version: number }[])
      .map(r => r.version)
  );

  const migrations = loadMigrations();
  const pending    = migrations.filter(m => !applied.has(m.version));

  if (pending.length === 0) return;

  const insert = db.prepare(
    "INSERT INTO schema_migrations (version, name) VALUES (?, ?)"
  );

  for (const m of pending) {
    db.transaction(() => {
      db.exec(m.sql);
      insert.run(m.version, m.name);
    })();
    console.log(`[migrate] shop=${shopId} ✓ ${m.version.toString().padStart(3, "0")}_${m.name}`);
  }
}

/**
 * Retourne les migrations appliquées sur une DB (pour diagnostics).
 */
export function getMigrationStatus(db: Database.Database): { version: number; name: string; applied_at: string }[] {
  try {
    return db.prepare("SELECT * FROM schema_migrations ORDER BY version").all() as any;
  } catch {
    return [];
  }
}
