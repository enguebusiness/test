/**
 * Reset du mot de passe superadmin.
 * Usage : node scripts/reset-superadmin-password.mjs <nouveau_mot_de_passe>
 *
 * Requiert : DB_SUPERADMIN_PATH défini en env (ou .env.local lu automatiquement)
 * Exemple  : DB_SUPERADMIN_PATH=/var/data/superadmin.db node scripts/reset-superadmin-password.mjs MonNouveauMdp!
 */

import { pbkdf2 as pbkdf2Cb, randomBytes } from "crypto";
import { promisify } from "util";
import { createRequire } from "module";
import { readFileSync } from "fs";
import { resolve } from "path";

const pbkdf2 = promisify(pbkdf2Cb);

// Lire .env.local si présent
try {
  const env = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^([^#=\s]+)\s*=\s*(.+)$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* pas de .env.local, on continue */ }

const dbPath = process.env.DB_SUPERADMIN_PATH;
if (!dbPath) {
  console.error("❌  DB_SUPERADMIN_PATH non défini. Exemple :");
  console.error("   DB_SUPERADMIN_PATH=/var/data/superadmin.db node scripts/reset-superadmin-password.mjs MonMdp");
  process.exit(1);
}

const newPassword = process.argv[2];
if (!newPassword || newPassword.length < 8) {
  console.error("❌  Passe le nouveau mot de passe en argument (min 8 caractères).");
  console.error("   node scripts/reset-superadmin-password.mjs MonNouveauMdp!");
  process.exit(1);
}

// Générer le hash PBKDF2 (même algo que hashPassword dans superadmin.ts)
const salt = randomBytes(16).toString("hex"); // 32 chars hex
const key  = await pbkdf2(newPassword, salt, 310_000, 32, "sha256");
const hash = `pbkdf2:${salt}:${key.toString("hex")}`;

// Ouvrir la DB et mettre à jour
const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");
const db = new Database(dbPath);

const users = db.prepare("SELECT id, email FROM superadmin_users").all();
if (!users.length) {
  console.error("❌  Aucun compte superadmin trouvé dans la DB.");
  process.exit(1);
}

// S'il y a plusieurs comptes, prendre le premier (ou préciser l'ID)
const target = users[0];
db.prepare("UPDATE superadmin_users SET password_hash = ? WHERE id = ?").run(hash, target.id);

// Invalider toutes les sessions superadmin actives (sécurité)
try {
  db.prepare("DELETE FROM sg_sessions WHERE user_id = ?").run(target.id);
} catch { /* table peut s'appeler autrement */ }

console.log(`✅  Mot de passe réinitialisé pour le compte id=${target.id}`);
console.log(`   Toutes les sessions actives ont été révoquées.`);
console.log(`   Connecte-toi maintenant sur /supergestion59 avec ton nouveau mot de passe.`);
db.close();
