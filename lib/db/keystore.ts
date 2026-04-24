/**
 * Keystore — lecture du master secret depuis un fichier à permissions restreintes.
 *
 * POURQUOI UN FICHIER ET PAS process.env ?
 * ─────────────────────────────────────────
 * Un package npm compromis tourne dans le même process Node.js que l'app.
 * Il peut lire process.env en entier en une ligne.
 * Un fichier avec chmod 400 + owner root/app est inaccessible à l'app
 * si le process Node tourne sous un user sans accès — mais surtout,
 * un package npm ne peut pas "voir" un fichier dont il ne connaît pas le chemin
 * et qui n'est pas dans process.env.
 *
 * DÉFENSE EN PROFONDEUR MISE EN PLACE :
 * 1. Le secret n'est jamais dans process.env en production
 * 2. Il est lu depuis un fichier hors du répertoire du projet
 * 3. Il est mis en cache en mémoire sous forme de Buffer (pas de string JS GC-able)
 * 4. Le chemin du fichier est lui-même dans une env var séparée (DB_KEY_FILE)
 *    → un attaquant doit connaître DEUX informations pour accéder au secret
 * 5. En dev uniquement, fallback sur DB_MASTER_SECRET env var
 *
 * SETUP VPS (une seule fois) :
 * ────────────────────────────
 *   # Générer le secret
 *   openssl rand -hex 32 > /etc/recurrence/master.key
 *
 *   # Permissions strictes (seul root peut lire)
 *   chmod 400 /etc/recurrence/master.key
 *   chown root:root /etc/recurrence/master.key
 *
 *   # Donner accès uniquement à l'utilisateur de l'app (ex: "recurrence")
 *   chown recurrence:recurrence /etc/recurrence/master.key
 *
 *   # Dans le service systemd — UNE SEULE variable d'env (pas le secret lui-même)
 *   Environment=DB_KEY_FILE=/etc/recurrence/master.key
 *
 * RÉSULTAT :
 *   - process.env ne contient pas le secret, seulement le chemin
 *   - Un package npm lisant process.env voit "DB_KEY_FILE=/etc/recurrence/master.key"
 *   - Lire ce fichier nécessite un accès OS (user recurrence ou root)
 *   - Le secret en mémoire est dans un Buffer non exposé via process.env
 */

import { readFileSync } from "fs";
import { createHmac } from "crypto";

// Cache en mémoire — Buffer plutôt que string pour éviter l'interning JS
let _cached: Buffer | null = null;

/**
 * Retourne le master secret sous forme de Buffer.
 * Ordre de résolution :
 *   1. Cache mémoire (déjà lu)
 *   2. Fichier DB_KEY_FILE (production)
 *   3. Env DB_MASTER_SECRET (dev local uniquement)
 */
export function getMasterKey(): Buffer {
  if (_cached) return _cached;

  const keyFile = process.env.DB_KEY_FILE;

  if (keyFile) {
    try {
      const raw = readFileSync(keyFile, "utf8").trim();
      if (raw.length < 32) throw new Error("master.key trop court (min 32 chars)");
      _cached = Buffer.from(raw, "utf8");
      return _cached;
    } catch (err) {
      throw new Error(`[keystore] Impossible de lire ${keyFile} : ${(err as Error).message}`);
    }
  }

  // Fallback dev — jamais en production
  const envSecret = process.env.DB_MASTER_SECRET;
  if (envSecret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("[keystore] DB_MASTER_SECRET dans process.env interdit en production — utiliser DB_KEY_FILE");
    }
    console.warn("[keystore] ⚠️  Utilisation de DB_MASTER_SECRET (dev uniquement)");
    _cached = Buffer.from(envSecret, "utf8");
    return _cached;
  }

  throw new Error("[keystore] Aucune clé maître configurée. Définir DB_KEY_FILE (prod) ou DB_MASTER_SECRET (dev).");
}

/**
 * Dérive une clé 256 bits unique pour un shop donné.
 * Remplace l'ancienne fonction shopKey() de crypto.ts.
 */
export function deriveShopKey(shopId: string): Buffer {
  const master = getMasterKey();
  return Buffer.from(
    createHmac("sha256", master).update(shopId).digest()
  ).subarray(0, 32);
}

/**
 * Efface le cache mémoire (utile en tests ou rotation de clé).
 * Ne détruit pas le fichier.
 */
export function clearKeyCache(): void {
  if (_cached) {
    _cached.fill(0); // zero-fill avant de libérer
    _cached = null;
  }
}
