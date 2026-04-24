/**
 * Gestionnaire de connexions SQLite — une DB par shop.
 *
 * Chaque shop a son propre fichier : {DB_DIR}/{shopId}.db
 * Les connexions sont mises en cache (Map) pour éviter de rouvrir le fichier
 * à chaque requête dans le même process Next.js.
 *
 * Variables d'environnement :
 *   DB_DIR  — chemin absolu vers le dossier des fichiers .db
 *             ex: /var/data/recurrence/shops
 */

import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { shopKey } from "./crypto";
import { runMigrations } from "./migrate";

type Db = Database.Database;

// Cache process-level (survit aux requêtes Next.js en mode server)
const cache = new Map<string, Db>();

function dbDir(): string {
  const dir = process.env.DB_DIR;
  if (!dir) throw new Error("DB_DIR non configuré");
  return dir;
}

/**
 * Retourne (et met en cache) la connexion SQLite pour un shop.
 * Crée le fichier s'il n'existe pas, puis applique les migrations manquantes.
 */
export function getDb(shopId: string): Db {
  if (cache.has(shopId)) return cache.get(shopId)!;

  const dir    = dbDir();
  fs.mkdirSync(dir, { recursive: true });
  const dbPath = path.join(dir, `${shopId}.db`);

  const db = new Database(dbPath);

  // Sécurité et optimisations SQLite
  db.pragma("journal_mode = DELETE");  // pas de fichier WAL en clair sur disque
  db.pragma("synchronous = FULL");     // durabilité maximale sans WAL
  db.pragma("foreign_keys = ON");      // intégrité référentielle
  db.pragma("temp_store = MEMORY");    // tables temporaires en RAM
  db.pragma("secure_delete = ON");     // pages supprimées écrasées à 0 (évite récupération forensique)
  db.pragma("auto_vacuum = INCREMENTAL"); // récupère l'espace sans VACUUM complet

  // Appliquer les migrations au premier accès
  runMigrations(db, shopId);

  cache.set(shopId, db);
  return db;
}

/**
 * Ferme et supprime du cache la connexion d'un shop.
 * Utile après suppression d'un shop ou en tests.
 */
export function closeDb(shopId: string): void {
  const db = cache.get(shopId);
  if (db) { db.close(); cache.delete(shopId); }
}

/**
 * Retourne tous les shop IDs dont le fichier .db existe.
 * Utilisé par le script de migration globale.
 */
export function allShopIds(): string[] {
  const dir = dbDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(f => f.endsWith(".db"))
    .map(f => f.slice(0, -3));
}

/**
 * Clé de chiffrement pour un shop (raccourci).
 */
export { shopKey };
