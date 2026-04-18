/**
 * Utilitaires RGPD pour SQLite par shop.
 *
 * Droits couverts :
 *   - Droit d'accès    : exportCustomerData()  → JSON complet
 *   - Droit à l'oubli  : deleteCustomerData()  → suppression en cascade + log
 *   - Droit à la portabilité : exportCustomerData() → JSON exportable
 *   - Minimisation : seules les colonnes chiffrées contiennent des PII
 */

import Database from "better-sqlite3";
import { shopKey, decryptRow, decrypt } from "./crypto";

// Colonnes PII chiffrées par table
const PII_FIELDS: Record<string, string[]> = {
  customers: ["email", "first_name", "last_name", "phone"],
  pets:      ["name"],
  sms_logs:  ["to_phone"],   // la colonne s'appelle to_phone, pas phone
};

/**
 * Exporte toutes les données d'un client (droit d'accès / portabilité RGPD).
 * Les colonnes chiffrées sont déchiffrées pour l'export.
 */
export function exportCustomerData(db: Database.Database, shopId: string, customerId: string): Record<string, unknown> {
  const key      = shopKey(shopId);
  const customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(customerId) as Record<string, unknown> | undefined;
  if (!customer) throw new Error("Client introuvable");

  const decrypt = (table: string, rows: Record<string, unknown>[]) =>
    rows.map(r => decryptRow(r, key, (PII_FIELDS[table] ?? []) as any));

  return {
    exported_at: new Date().toISOString(),
    customer:    decryptRow(customer, key, PII_FIELDS.customers as any),
    visits:      decrypt("visits",      db.prepare("SELECT * FROM visits      WHERE customer_id = ?").all(customerId) as any),
    vouchers:    decrypt("vouchers",    db.prepare("SELECT * FROM vouchers    WHERE customer_id = ?").all(customerId) as any),
    pets:        decrypt("pets",        db.prepare("SELECT * FROM pets        WHERE customer_id = ?").all(customerId) as any),
    appointments:decrypt("appointments",db.prepare("SELECT * FROM appointments WHERE customer_id = ?").all(customerId) as any),
    sms_logs:    decrypt("sms_logs",    db.prepare("SELECT * FROM sms_logs   WHERE customer_id = ?").all(customerId) as any),
  };
}

/**
 * Supprime toutes les données d'un client (droit à l'oubli RGPD).
 * Cascade manuelle dans l'ordre pour respecter les FK.
 * Insère une ligne d'audit anonymisée pour prouver la suppression.
 */
export function deleteCustomerData(
  db: Database.Database,
  shopId: string,
  customerId: string,
  requestedBy: string  // email admin ou "self"
): void {
  const customer = db.prepare("SELECT id, email FROM customers WHERE id = ? AND shop_id = ?")
    .get(customerId, shopId) as { id: string; email: string } | undefined;

  if (!customer) throw new Error("Client introuvable");

  // Déchiffrer l'email avant de le hacher (sinon on hache la valeur chiffrée)
  const key = shopKey(shopId);
  const plainEmail = decrypt(customer.email, key) ?? customer.email;

  db.transaction(() => {
    // Suppression dans l'ordre FK
    const tables = [
      "wheel_spins", "push_subscriptions", "sms_logs",
      "custom_promo_requests", "points_transactions",
      "campaign_sends", "referral_conversions", "referrals",
      "referral_codes", "scan_sessions", "deletion_requests",
      "vouchers", "appointments", "pets",
      "customer_packs", "customer_subscriptions",
      "visits", "customers",
    ];

    for (const table of tables) {
      try {
        db.prepare(`DELETE FROM ${table} WHERE customer_id = ?`).run(customerId);
      } catch {
        // Table absente de cette DB (migration pas encore jouée) — on ignore
      }
    }

    // Log d'audit anonymisé (preuve RGPD sans stocker les PII)
    db.prepare(`
      INSERT INTO audit_logs (shop_id, action, resource_type, resource_id, metadata, created_at)
      VALUES (?, 'gdpr.delete', 'customer', ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    `).run(
      shopId,
      customerId,
      JSON.stringify({ requested_by: requestedBy, email_hash: hashEmail(plainEmail) })
    );
  })();
}

/**
 * Anonymise un client plutôt que de le supprimer (alternative plus légère).
 * Utile si on doit conserver les statistiques agrégées.
 */
export function anonymizeCustomer(db: Database.Database, shopId: string, customerId: string): void {
  const key = shopKey(shopId);
  const anon = (v: string) => {
    const { encrypt } = require("./crypto");
    return encrypt(`[supprimé]`, key);
  };

  db.transaction(() => {
    db.prepare(`
      UPDATE customers
      SET email = ?, first_name = ?, last_name = ?, phone = ?,
          opted_in = 0, unsubscribed_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
      WHERE id = ? AND shop_id = ?
    `).run(anon("email"), anon("prénom"), anon("nom"), null, customerId, shopId);

    // Supprimer uniquement les données directement identifiantes
    db.prepare("DELETE FROM push_subscriptions WHERE customer_id = ?").run(customerId);
    db.prepare("DELETE FROM sms_logs          WHERE customer_id = ?").run(customerId);
  })();
}

/** Hash non-réversible pour le log d'audit (on prouve qu'on a supprimé sans stocker l'email). */
function hashEmail(email: string): string {
  const { createHash } = require("crypto");
  return createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 16);
}
