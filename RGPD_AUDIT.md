# AUDIT RGPD TECHNIQUE — RÉCURRENCE PAR HOOKLAB

*Réalisé le 18 avril 2026 · Base : analyse statique complète du code source*

---

## 1. RÉSUMÉ EXÉCUTIF

### Niveau de risque global : MOYEN-ÉLEVÉ

L'infrastructure de sécurité technique est sérieusement construite : AES-256-GCM par boutique avec clé dérivée HMAC, PBKDF2 à 310 000 itérations, sessions révocables, TOTP obligatoire en superadmin, gestion des suppressions et demandes RGPD existante.

Cependant, plusieurs violations directes du RGPD sont présentes dans le code et nécessitent correction avant tout contrôle CNIL ou incident.

### Principaux problèmes

| # | Gravité | Problème |
|---|---------|----------|
| 1 | CRITIQUE | `audit_logs.metadata` stocke emails et noms en clair dans un JSON |
| 2 | CRITIQUE | `phone_normalized` stocké en clair dans `customers` |
| 3 | CRITIQUE | `referee_email` stocké en clair dans `referrals` |
| 4 | CRITIQUE | `deletion_requests` : `customer_email` + `customer_name` en clair |
| 5 | CRITIQUE | `forgot-password` : 3 console.log exposant l'email admin |
| 6 | ÉLEVÉ | `rcc_token` : `httpOnly: false`, durée 10 ans, expose l'email dans le HMAC |
| 7 | ÉLEVÉ | `sms_logs.to_phone` en clair + bug clé RGPD (`"phone"` au lieu de `"to_phone"`) |
| 8 | ÉLEVÉ | Politique de confidentialité incomplète (Brevo, Zettle, Square, Apple/Google Wallet absents) |
| 9 | ÉLEVÉ | Export CSV superadmin non journalisé dans `audit_sg` |
| 10 | MOYEN | Resend webhook secret en query param (visible dans les logs HTTP) |
| 11 | MOYEN | Pas de self-service suppression pour le client final |
| 12 | MOYEN | `shops_registry.admin_email` en clair dans la DB superadmin |
| 13 | MOYEN | `birth_month_day` en clair dans `customers` |
| 14 | MOYEN | Durée de conservation non définie pour `audit_logs` et `sms_logs` |
| 15 | FAIBLE | `customers.notes` en clair |
| 16 | FAIBLE | `pets.notes` et `pets.breed` en clair (données santé potentielles) |

### Ce qui est déjà correct

- Chiffrement AES-256-GCM sur les champs PII principaux (email, prénom, nom, téléphone)
- PBKDF2 à 310 000 itérations pour les mots de passe (au-dessus des recommandations NIST)
- Sessions révocables en DB avec jti unique
- TOTP obligatoire en superadmin
- Logique de suppression complète (cascade, anonymisation, audit avec hash SHA-256)
- Purge automatique photos de séance après 2 ans (cron)
- Route `/politique-confidentialite` existante avec des éléments substantiels
- Route `/unsubscribe` fonctionnelle
- Page admin de gestion des demandes de suppression (art. 17)
- Aucun tracker tiers (Google Analytics, Meta Pixel, etc.)
- Stockage fichiers auto-hébergé (MinIO) — pas de fuite vers AWS S3 public
- Strip EXIF automatique via Sharp sur les photos uploadées

---

## 2. CARTOGRAPHIE DES DONNÉES PERSONNELLES

### 2.1 Clients fidélité (utilisateurs finaux)

| Type de donnée | Collecté à | Usage | Stockage | Destinataires externes | Risque |
|---------------|-----------|-------|----------|----------------------|--------|
| Email | Inscription caisse / réservation / welcome page | Marketing, transactionnel, identification | `customers.email` AES-256-GCM | Resend | Transfert USA — DPA à vérifier |
| Prénom | Inscription | Personnalisation emails/SMS | `customers.first_name` AES-256-GCM | Resend | OK si DPA |
| Nom | Inscription | Identification | `customers.last_name` AES-256-GCM | Resend | OK si DPA |
| Téléphone | Inscription | SMS marketing, rappels | `customers.phone` AES-256-GCM MAIS `phone_normalized` EN CLAIR | Brevo (SMS) | CRITIQUE : phone_normalized non chiffré |
| Date naissance (MM-DD) | Welcome page (optionnel) | Cadeau anniversaire | `customers.birth_month_day` EN CLAIR | Aucun | Donnée de naissance en clair |
| Comportement email | Pixel tracking maison + webhook Resend | Segmentation, score engagement | `last_email_opened_at`, `last_email_clicked_at` | Aucun | Base légale à préciser |
| Comportement wallet | Lecture URL wallet | Scoring | `last_wallet_viewed_at` | Aucun | Idem |
| Opt-in / consentement | Formulaire inscription + optin URL | Marketing | `opted_in`, `opted_in_at`, `sms_opted_in` | Aucun | Preuve de consentement présente ✅ |
| Notes libres admin | Interface admin | Information interne | `customers.notes` EN CLAIR | Aucun | Contenu inconnu, potentiellement sensible |
| Token Apple Wallet | Génération pass | Push notifications | `apple_push_token` EN CLAIR | Apple (APN) | Apple reçoit push |
| ID Google Wallet | Génération pass | Wallet | `google_wallet_object_id` | Google Wallet API | Google reçoit données wallet |
| Email filleul | Formulaire parrainage | Parrainage | `referrals.referee_email` EN CLAIR | Resend | CRITIQUE : email tiers en clair, base légale douteuse |

### 2.2 Commerçants (admins boutique)

| Type | Stockage | Chiffrement | Destinataires | Risque |
|------|----------|-------------|---------------|--------|
| Email admin | `admin_users.email` | AES-256-GCM ✅ | Resend | OK |
| Mot de passe | `admin_users.password_hash` | PBKDF2 ✅ | Aucun | OK |
| TOTP secret | `admin_users.totp_secret_enc` | AES-256-GCM ✅ | Aucun | OK |
| Email admin dans shops_registry | `shops_registry.admin_email` | EN CLAIR | Aucun (DB superadmin) | Non chiffré dans registry |
| Clé Stripe boutique | `shops.stripe_secret_key` | AES-256-GCM ✅ | Stripe | OK |
| Téléphone rebooking | `shops.rebooking_phone` dans sms_settings JSON | EN CLAIR | Aucun | Faible |

### 2.3 Données de paiement

| Type | Flux | Stockage local | Destinataire |
|------|------|---------------|--------------|
| Paiement CB | `POST /api/book/[shopSlug]/checkout` → Stripe | Aucun stockage local (Stripe gère) | Stripe (USA) |
| Montants transactions POS | Webhooks SumUp/Square/Zettle/Hiboutik | `pos_transactions` (montant, items) — pas de données CB | POS providers |
| Abonnements Stripe | Webhook Stripe | `stripe_customer_id`, `stripe_subscription_id` | Stripe |

CB : zéro stockage local — délégation totale à Stripe. Correct au regard PCI-DSS.

### 2.4 Animaux (données indirectement identifiantes)

| Type | Stockage | Chiffrement | Risque |
|------|----------|-------------|--------|
| Nom animal | `pets.name` | AES-256-GCM ✅ | OK |
| Race | `pets.breed` | EN CLAIR | Indirectement identifiant si race rare |
| Date naissance animal | `pets.birth_date` | EN CLAIR | Faible |
| Photo animal | MinIO (`pets.photo_url`) | EN CLAIR (URL) | Photo peut révéler l'intérieur du domicile |
| Notes vétérinaires | `pets.notes` | EN CLAIR | Potentiellement sensible (santé) |

### 2.5 Prospects Hooklab (pipeline commercial)

| Type | Stockage | Chiffrement |
|------|----------|-------------|
| Prénom, nom, email, téléphone | `prospects` DB superadmin | AES-256-GCM ✅ |
| Société, poste, source, notes | `prospects` DB superadmin | EN CLAIR |

### 2.6 Logs et traçabilité

| Table | Données personnelles | Chiffrement | Durée de conservation |
|-------|---------------------|-------------|----------------------|
| `audit_logs` | `metadata` JSON : email, nom client EN CLAIR | Aucun | Non définie — pas de purge visible |
| `sms_logs` | `to_phone` E.164 EN CLAIR | Aucun | Non définie |
| `campaign_sends` | `customer_id` (FK) | — | Non définie |
| Console.log serveur | Email admin (forgot-password) | Aucun | Selon rotation logs système |

---

## 3. PROBLÈMES DE CONFORMITÉ DÉTAILLÉS

---

### CRITIQUE — P01 : `audit_logs.metadata` contient des PII en clair

**Fichiers concernés** :
- `app/api/customers/register/route.ts` : appel `logAdminAction` avec `{ email: decCustomer.email, name: ... }`
- `lib/db/` : table `audit_logs`, colonne `metadata TEXT`

**Problème** : La table `audit_logs` journalise les actions admin avec un champ `metadata` JSON stocké en clair. L'email et le nom déchiffrés sont stockés dans un log alors que les données principales sont chiffrées.

**Risque RGPD** : Les données personnelles hors périmètre chiffré créent une copie non protégée. En cas d'accès non autorisé à la DB, ces logs exposent des PII. Violation art. 32 RGPD.

**Correctif** :
```typescript
// Avant
logAdminAction("customer.register", shopId, { email: decCustomer.email, name: fullName });

// Après — référence opaque uniquement
logAdminAction("customer.register", shopId, {
  customer_ref: customerId,
  email_hash: createHash("sha256").update(decCustomer.email).digest("hex").slice(0, 16),
});
```

**Priorité** : Immédiate

---

### CRITIQUE — P02 : `phone_normalized` stocké en clair

**Fichiers concernés** :
- `migrations/006_*.sql` : `ALTER TABLE customers ADD COLUMN phone_normalized TEXT`
- `lib/db/` : `decryptRow()` ne couvre pas `phone_normalized`

**Problème** : `phone` est chiffré AES-256-GCM mais `phone_normalized` (même numéro, format E.164) est en clair. La cohérence du modèle de chiffrement est rompue.

**Risque RGPD** : Violation art. 32 — le chiffrement de `phone` devient partiellement inutile.

**Correctif** : Chiffrer via `encryptField()` lors de l'insertion, déchiffrer à la lecture. Si ce champ sert uniquement au matching SMS, envisager de le supprimer et recalculer depuis `phone`.

Script de migration à exécuter sur chaque DB boutique :
```typescript
const rows = db.prepare(
  "SELECT id, phone_normalized FROM customers WHERE phone_normalized IS NOT NULL"
).all() as any[];
for (const row of rows) {
  db.prepare("UPDATE customers SET phone_normalized = ? WHERE id = ?")
    .run(encryptField(row.phone_normalized, key), row.id);
}
```

**Priorité** : Immédiate

---

### CRITIQUE — P03 : `referrals.referee_email` en clair

**Fichiers concernés** :
- `migrations/` : table `referrals`, colonne `referee_email TEXT`

**Problème** : L'email du filleul (tiers non encore client) est stocké en clair.

**Risque RGPD** : Double problème — base légale douteuse pour collecter l'email d'un tiers via un parrain + absence de chiffrement. Art. 5 §1 f) et art. 32.

**Correctif** :
1. Chiffrer `referee_email` avec `encryptField()` comme les autres emails
2. Documenter la base légale (intérêt légitime ?) et la durée de conservation
3. Envisager de ne stocker que le hash de l'email pour le contrôle d'unicité

**Priorité** : Immédiate

---

### CRITIQUE — P04 : `deletion_requests` contient des PII en clair

**Fichiers concernés** :
- `migrations/` : table `deletion_requests`, colonnes `customer_email TEXT`, `customer_name TEXT`

**Problème** : La table de gestion des suppressions stocke en clair les données à supprimer — paradoxe direct.

**Risque RGPD** : Violation art. 32. Les données les plus sensibles (puisque c'est une demande de suppression) sont les moins protégées.

**Correctif** :
```sql
-- Ne stocker que l'ID client et le hash de l'email (pour audit trail)
-- Remplacer customer_email par customer_email_hash TEXT (SHA-256 tronqué)
-- Remplacer customer_name par customer_id TEXT (FK vers customers)
```

**Priorité** : Immédiate

---

### CRITIQUE — P05 : Console logs exposant des emails admin

**Fichiers concernés** :
- `app/api/auth/forgot-password/route.ts` lignes ~40, ~82, ~91
- `app/api/appointments/route.ts` ligne ~177

**Problème** : Le handler `forgot-password` logue l'email admin en clair 3 fois :
```typescript
console.log(`[forgot-password] ${shopIds.length} shops à scanner pour ${email}`)
console.log(`[forgot-password] aucun utilisateur trouvé pour ${email}`)
console.log(`[forgot-password] token créé, envoi email à ${email}`)
```
Le handler appointments logue `customerEmail` déchiffré.

**Risque RGPD** : Les logs serveur (stdout Node.js) sont collectés par Dokploy/OVH sans durée définie ni protection. Art. 32.

**Correctif** :
```typescript
// forgot-password/route.ts
console.log(`[forgot-password] ${shopIds.length} shops scannés`);
console.log(`[forgot-password] aucun utilisateur trouvé`);
console.log(`[forgot-password] token créé, envoi en cours`);

// appointments/route.ts
console.log("[appointments POST] confirm email check — customerId:", data.customer_id);
// supprimer le log de customerEmail
```

**Priorité** : Immédiate (correction en < 30 min)

---

### ÉLEVÉ — P06 : Cookie `rcc_token` — httpOnly: false + durée 10 ans

**Fichiers concernés** :
- Handlers `welcome` / `optin` créant le cookie

**Problème** : Le cookie d'identification client `rcc_token` est accessible via `document.cookie` (XSS potentiel) et a une durée de vie de 10 ans. Le token HMAC contient `shopId` et `email` dans son payload (encodé base64, non chiffré).

**Risque RGPD** : Art. 32 — exposition au vol par XSS. Durée de 10 ans = non-respect du principe de minimisation temporelle (art. 5 §1 e).

**Correctif** :
```typescript
// Passer httpOnly: true (si le JS n'a pas besoin de lire ce cookie)
// Réduire la durée à 1 an maximum
// Remplacer le payload email par un identifiant opaque (customerId)
const payload = `${shopId}:${customerId}:${Date.now()}`;  // pas d'email
```

**Priorité** : 7 jours

---

### ÉLEVÉ — P07 : `sms_logs.to_phone` en clair + bug RGPD export

**Fichiers concernés** :
- `migrations/` : `sms_logs.to_phone TEXT`
- `lib/db/gdpr.ts` : `PII_FIELDS.sms_logs = ["phone"]` (mauvaise clé — la colonne s'appelle `to_phone`)

**Problème** : Numéros de téléphone en clair dans les logs SMS. Et la clé utilisée dans la fonction RGPD est incorrecte : le droit d'accès (art. 15) et le droit à l'effacement (art. 17) sont cassés pour les données SMS.

**Risque RGPD** : Double violation — données non chiffrées + exercice des droits non fonctionnel.

**Correctif immédiat** :
```typescript
// lib/db/gdpr.ts
const PII_FIELDS: Record<string, string[]> = {
  sms_logs: ["to_phone"],   // corriger "phone" -> "to_phone"
  // ...
};
```

**Correctif complet** : Ajouter une purge automatique `sms_logs` après 90 jours (données de communication non nécessaires à long terme).

**Priorité** : Immédiate pour le bug, 30 jours pour la purge

---

### ÉLEVÉ — P08 : Politique de confidentialité incomplète

**Fichiers concernés** :
- `app/(marketing)/politique-confidentialite/` (ou route équivalente)

**Sous-traitants absents de la politique** :

| Sous-traitant | Usage | Données transmises | Pays |
|--------------|-------|-------------------|------|
| Brevo (Sendinblue) | SMS marketing | Numéro téléphone, message | France/UE ✅ |
| Apple (APN) | Push Wallet notifications | Token push Apple | USA |
| Google (Wallet API) | Passes de fidélité | ID client, données wallet | USA |
| Zettle by PayPal | POS webhooks | Transactions | USA |
| Square | POS webhooks | Transactions | USA |

**Risque RGPD** : Art. 13 et 14 — obligation d'informer les personnes des destinataires et des transferts hors UE.

**Correctif** : Mettre à jour la politique avec le tableau complet des sous-traitants, pays d'hébergement, et garanties (clauses contractuelles types pour transferts USA).

**Priorité** : 7 jours (obligation légale directe)

---

### ÉLEVÉ — P09 : Export CSV superadmin sans audit log

**Fichiers concernés** :
- `app/api/supergestion59/shops/[shopId]/export/route.ts`

**Problème** : La route exporte en clair toutes les PII clients d'une boutique (prénom, nom, email, téléphone, visites...) sans enregistrer cet accès dans `audit_sg`.

**Risque RGPD** : Art. 5 §2 — accountability. Un export silencieux d'une DB entière est indétectable.

**Correctif** :
```typescript
// Ajouter avant le return du CSV
await logSuperadminAction("data.export.customers", {
  shopId,
  rowCount: customers.length,
  exportedAt: new Date().toISOString(),
  requestedBy: session.userId,
  requestIp: request.headers.get("x-forwarded-for") ?? "unknown",
});
```

**Priorité** : 7 jours

---

### MOYEN — P10 : Secret Resend webhook en query parameter

**Fichiers concernés** :
- `app/api/webhooks/resend/route.ts` : authentification via `searchParams.get("secret")`

**Problème** : Le secret d'authentification du webhook Resend passe dans l'URL (`?secret=...`), visible dans les logs HTTP du serveur (Nginx, Dokploy, reverse proxy).

**Correctif** :
```typescript
// Migrer vers un header HTTP
const secret = request.headers.get("x-webhook-secret") ?? "";
if (!timingSafeEqual(Buffer.from(secret), Buffer.from(process.env.RESEND_WEBHOOK_SECRET!)))
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
```
Reconfigurer l'URL webhook dans le dashboard Resend pour envoyer le header.

**Priorité** : 30 jours

---

### MOYEN — P11 : Pas de self-service suppression pour le client final

**Problème** : Le client ne peut pas demander lui-même sa suppression depuis la page `/welcome`. Il doit passer par le commerçant, qui doit approuver la demande.

**Risque RGPD** : Art. 17 — le droit à l'effacement doit être exercé "sans retard injustifié". Un workflow passant par le commerçant crée une dépendance et un délai potentiellement non conforme.

**Correctif** : Ajouter un bouton "Supprimer mes données" dans la page `/welcome` (protégée par `rcc_token`), qui crée directement une `deletion_request` exécutée automatiquement après un délai de 30 jours.

**Priorité** : 30 jours

---

### MOYEN — P12 : `shops_registry.admin_email` en clair dans la DB superadmin

**Fichiers concernés** :
- `migrations/sg/001_initial.sql` : `admin_email TEXT` dans `shops_registry`

**Problème** : L'email des commerçants est chiffré dans leur DB individuelle mais stocké en clair dans la DB superadmin.

**Correctif** : Chiffrer avec la clé superadmin (déjà utilisée pour les prospects). Adapter les requêtes de recherche (index sur hash si nécessaire).

**Priorité** : 30 jours

---

### MOYEN — P13 : `birth_month_day` en clair

**Fichiers concernés** :
- `migrations/` : colonne `birth_month_day TEXT` dans `customers`

**Problème** : La date d'anniversaire (MM-DD) des clients est en clair. Non couverte par `decryptRow()`.

**Correctif** : Chiffrer via `encryptField()`. Ou, si la finalité est uniquement l'envoi d'email d'anniversaire, stocker uniquement le mois (minimisation).

**Priorité** : 30 jours

---

### MOYEN — P14 : Durée de conservation non définie pour `audit_logs` et `sms_logs`

**Problème** : Aucune purge automatique visible pour ces tables. Elles grossissent indéfiniment.

**Correctif** :
```typescript
// Ajouter dans les crons existants (app/api/cron/)
db.prepare("DELETE FROM audit_logs WHERE created_at < datetime('now', '-12 months')").run();
db.prepare("DELETE FROM sms_logs WHERE sent_at < datetime('now', '-90 days')").run();
```

**Priorité** : 30 jours

---

### FAIBLE — P15 : `customers.notes` en clair

**Problème** : Champ texte libre admin potentiellement sensible (comportement, problèmes, remarques) stocké en clair.

**Correctif** : Chiffrer avec `encryptField()`. Ajouter une consigne dans l'interface sur les données à ne pas saisir.

**Priorité** : 90 jours

---

### FAIBLE — P16 : `pets.notes` et `pets.breed` en clair

**Problème** : Les notes sur l'animal peuvent contenir des informations vétérinaires (maladies, traitements) — indirectement liées au propriétaire.

**Correctif** : Chiffrer `pets.notes` et `pets.breed`.

**Priorité** : 90 jours

---

## 4. CORRECTIFS RECOMMANDÉS

### 4.1 Migration de base de données — champs à chiffrer

Script de migration one-shot à exécuter sur chaque DB boutique :

```typescript
// scripts/migrate-encrypt-fields.ts
import { getDb } from "@/lib/db/client";
import { deriveShopKey } from "@/lib/db/keystore";
import { encryptField } from "@/lib/db/crypto";

async function migrateShop(shopId: string) {
  const db = getDb(shopId);
  const key = await deriveShopKey(shopId);

  // phone_normalized
  const phones = db.prepare(
    "SELECT id, phone_normalized FROM customers WHERE phone_normalized IS NOT NULL AND phone_normalized NOT LIKE 'enc:%'"
  ).all() as any[];
  for (const row of phones) {
    db.prepare("UPDATE customers SET phone_normalized = ? WHERE id = ?")
      .run(encryptField(row.phone_normalized, key), row.id);
  }

  // referee_email
  const refs = db.prepare(
    "SELECT id, referee_email FROM referrals WHERE referee_email IS NOT NULL AND referee_email NOT LIKE 'enc:%'"
  ).all() as any[];
  for (const ref of refs) {
    db.prepare("UPDATE referrals SET referee_email = ? WHERE id = ?")
      .run(encryptField(ref.referee_email, key), ref.id);
  }

  // birth_month_day
  const bdays = db.prepare(
    "SELECT id, birth_month_day FROM customers WHERE birth_month_day IS NOT NULL AND birth_month_day NOT LIKE 'enc:%'"
  ).all() as any[];
  for (const row of bdays) {
    db.prepare("UPDATE customers SET birth_month_day = ? WHERE id = ?")
      .run(encryptField(row.birth_month_day, key), row.id);
  }
}
```

### 4.2 Correction immédiate du bug RGPD `sms_logs`

```typescript
// lib/db/gdpr.ts
const PII_FIELDS: Record<string, string[]> = {
  customers: ["email", "first_name", "last_name", "phone", "phone_normalized"],
  pets: ["name"],
  sms_logs: ["to_phone"],   // corriger "phone" -> "to_phone"
};
```

### 4.3 Purge automatique des logs

```typescript
// app/api/cron/log-cleanup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getAllShopIds } from "@/lib/db/shop-list"; // à adapter selon l'implémentation

export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET)
    return new Response("Unauthorized", { status: 401 });

  const shopIds = getAllShopIds();
  for (const shopId of shopIds) {
    const db = getDb(shopId);
    db.prepare("DELETE FROM audit_logs WHERE created_at < datetime('now', '-12 months')").run();
    db.prepare("DELETE FROM sms_logs WHERE sent_at < datetime('now', '-90 days')").run();
    db.prepare("DELETE FROM campaign_sends WHERE sent_at < datetime('now', '-24 months')").run();
  }
  return NextResponse.json({ ok: true });
}
```

### 4.4 Self-service suppression client

```tsx
// Dans app/(client)/welcome/WelcomeContent.tsx — ajouter en bas de page
<button
  onClick={handleRequestDeletion}
  className="text-xs text-gray-400 underline mt-8"
>
  Supprimer mes données personnelles
</button>

// Nouvelle route : POST /api/customers/deletion-request (accessible avec rcc_token)
// Crée une deletion_request avec status = "pending_auto"
// Exécution automatique après 30 jours si non annulée par le client
```

### 4.5 Audit log des exports superadmin

```typescript
// app/api/supergestion59/shops/[shopId]/export/route.ts
// Ajouter avant le return du CSV :
await logSuperadminAction("data.export.customers", {
  shopId,
  rowCount: customers.length,
  exportedAt: new Date().toISOString(),
  requestedBy: session.userId,
  requestIp: request.headers.get("x-forwarded-for") ?? "unknown",
});
```

### 4.6 Helper log sans PII

```typescript
// lib/log-helpers.ts
import { createHash } from "crypto";

export function hashForLog(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

// Usage
console.log(`[forgot-password] ref: ${hashForLog(email)}`);
```

---

## 5. QUICK WINS — Actions < 1 journée

| # | Action | Fichier(s) | Durée estimée |
|---|--------|-----------|---------------|
| QW1 | Supprimer les 3 console.log avec email dans forgot-password | `app/api/auth/forgot-password/route.ts` | 10 min |
| QW2 | Supprimer le console.log email dans appointments | `app/api/appointments/route.ts` | 5 min |
| QW3 | Corriger `PII_FIELDS.sms_logs["phone"]` -> `"to_phone"` | `lib/db/gdpr.ts` | 5 min |
| QW4 | Remplacer email par customer_ref dans logAdminAction de register | `app/api/customers/register/route.ts` | 15 min |
| QW5 | Ajouter `BREVO_API_KEY`, `DB_DIR`, `DB_SUPERADMIN_PATH` dans `.env.example` | `.env.example` | 5 min |
| QW6 | Ajouter Brevo comme sous-traitant dans la politique de confidentialité | page politique | 20 min |
| QW7 | Ajouter log d'audit sur l'export CSV superadmin | `app/api/supergestion59/shops/[shopId]/export/route.ts` | 15 min |

---

## 6. ROADMAP PRIORISÉE

### Immédiat (cette semaine)

| Priorité | Action | Problème résolu |
|----------|--------|----------------|
| 1 | Corriger `PII_FIELDS.sms_logs` bug (QW3) | Droits art. 17 cassés |
| 2 | Supprimer logs emails admin (QW1, QW2) | Fuite PII dans logs serveur |
| 3 | Nettoyer `logAdminAction` -> pas d'email en clair (QW4) | `audit_logs` PII en clair |
| 4 | Chiffrer `referrals.referee_email` (migration + code) | Email tiers en clair |
| 5 | Chiffrer `phone_normalized` ou le supprimer | Numéro en clair |
| 6 | Ajouter log audit sur export CSV superadmin (QW7) | Accountability |

### 7 jours

| Action | Problème résolu |
|--------|----------------|
| Mettre à jour politique de confidentialité (Brevo, Apple, Google, Zettle, Square) | Art. 13 RGPD |
| Passer `rcc_token` en `httpOnly: true` (vérifier usage JS d'abord) | XSS + cookie sensible |
| Réduire durée `rcc_token` à 1 an maximum | Minimisation |
| Chiffrer `deletion_requests.customer_email` ou remplacer par ID+hash | PII en clair |
| Chiffrer `birth_month_day` | Donnée de naissance en clair |

### 30 jours

| Action | Problème résolu |
|--------|----------------|
| Migrer secret Resend webhook vers header HTTP | Logs serveur |
| Ajouter self-service suppression client dans /welcome | Art. 17 RGPD |
| Ajouter cron de purge `audit_logs` (12 mois) et `sms_logs` (90 jours) | Conservation |
| Chiffrer `shops_registry.admin_email` dans DB superadmin | PII commerçant |
| Chiffrer `customers.notes` | Contenu inconnu en clair |
| Vérifier et documenter les DPA avec Resend (USA), Apple, Google | Transfert hors UE |

### 90 jours

| Action | Problème résolu |
|--------|----------------|
| Chiffrer `pets.notes` et `pets.breed` | Données santé animal |
| Créer registre des traitements formel (art. 30) | Obligation légale |
| Définir et documenter les durées de conservation par type de donnée | Art. 5 §1 e) |
| Revoir base légale du tracking email (`last_email_opened_at`, `last_email_clicked_at`) | Art. 6 RGPD |
| Procédure formelle de réponse aux demandes RGPD (délai 30 jours art. 12) | Art. 12-22 RGPD |

---

## 7. QUESTIONS OUVERTES

Points non déterminables depuis le code seul :

| # | Question | Importance |
|---|----------|-----------|
| Q1 | DPA Resend : avez-vous signé un Data Processing Agreement ? Resend est américain — transfert hors UE encadré par SCCs ? | Critique |
| Q2 | DPA Brevo : confirmation contractuelle pour les SMS ? | Élevé |
| Q3 | Backups SQLite : où sont-ils hébergés (OVH Object Storage, local) ? Sont-ils chiffrés ? | Critique |
| Q4 | Hébergement MinIO : même VPS OVH ? Photos sauvegardées ? | Élevé |
| Q5 | Accès aux logs serveur : qui a accès aux logs stdout/stderr ? Durée de rétention ? | Élevé |
| Q6 | Accès production : combien de personnes ont accès SSH au VPS / console Dokploy ? | Élevé |
| Q7 | Données de mineurs : un client < 15 ans peut-il s'inscrire ? Mécanisme de vérification d'âge ? | Moyen |
| Q8 | Données de santé : les notes grooming peuvent-elles contenir des données médicales animales ? | Moyen |
| Q9 | Registre des traitements : avez-vous un registre art. 30 formalisé ? | Élevé |
| Q10 | DPO : avez-vous désigné un délégué à la protection des données ? (Potentiellement obligatoire pour un SaaS B2B2C traitant des données de tiers à grande échelle) | Élevé |
| Q11 | Procédure violation 72h : en cas de fuite, avez-vous une procédure de notification CNIL (art. 33) ? | Critique |
| Q12 | Contrats commerçants : vos CGV incluent-ils une clause de sous-traitance RGPD (art. 28) ? Vous êtes sous-traitant de leurs données clients. | Critique |
| Q13 | Google Fonts : `next/font/google` génère-t-il un appel runtime vers fonts.googleapis.com ? (À vérifier en production — si oui, problème de transfert hors UE sans consentement) | Moyen |
| Q14 | Staging : si un environnement de test existe, utilise-t-il de vraies données de production ? | Élevé |
| Q15 | Politique de conservation : quelle est la durée interne définie pour les données clients ? (Seule la purge photos 2 ans est codée) | Élevé |

---

## 8. CHECKLIST RGPD TECHNIQUE — ÉTAT ACTUEL

| Critère | État | Notes |
|---------|------|-------|
| Chiffrement des PII principales | Partiel | phone_normalized, referee_email, notes en clair |
| Hashing mots de passe | OK | PBKDF2 310k itérations |
| Sessions sécurisées | OK | httpOnly, secure, révocables |
| TOTP admin | OK | Optionnel shop, obligatoire superadmin |
| Logs sans PII | NON | forgot-password, appointments logguent des emails |
| Suppression client | Partiel | Workflow admin requis, pas de self-service |
| Export RGPD fonctionnel | Bug | sms_logs non traitée (mauvaise clé colonne) |
| Purge automatique | Partiel | Photos 2 ans OK, logs non |
| Sous-traitants documentés | Incomplet | Brevo, Apple, Google, Zettle, Square manquants |
| Base légale documentée | Partiel | Politique présente mais incomplète |
| Tracking sans tiers | OK | Aucun analytics externe |
| Cookie consentement | OK | Pas de cookies non-essentiels |
| rcc_token sécurité | NON | httpOnly: false, 10 ans |
| DPA sous-traitants | Inconnu | Non vérifiable dans le code |
| Registre des traitements | Inconnu | Non visible dans le code |
| Procédure violation 72h | Inconnu | Non visible dans le code |
| Contrats commerçants art. 28 | Inconnu | Non visible dans le code |

---

## 9. DOCUMENTS LÉGAUX À PRODUIRE OU VÉRIFIER

| Document | Statut probable | Priorité |
|----------|----------------|----------|
| Politique de confidentialité publique | Existe — à mettre à jour | Immédiat |
| CGU boutiques (B2C) | Existe | — |
| **Contrat de sous-traitance art. 28 avec les boutiques** | À créer/vérifier | Critique |
| DPA avec Resend | À signer/vérifier | Critique |
| DPA avec Brevo | À signer/vérifier | Élevé |
| Registre des traitements (art. 30) | À créer | Élevé |
| Procédure de réponse aux demandes (art. 12) | À créer | Élevé |
| Procédure de notification de violation (art. 33) | À créer | Critique |
| Politique de conservation des données | À créer | Élevé |

> **Point juridique critique** : Récurrence est un **sous-traitant** des boutiques (vous traitez les données de leurs clients pour leur compte). Chaque boutique est responsable de traitement pour ses propres clients. Vous devez avoir un **contrat art. 28 RGPD** avec chaque boutique cliente précisant les obligations mutuelles. C'est le document le plus important à vérifier — s'il manque, c'est une non-conformité structurelle, indépendamment de toute la qualité technique du code.
