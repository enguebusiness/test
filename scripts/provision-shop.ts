/**
 * Script de provisionnement d'une nouvelle boutique cliente
 *
 * Usage :
 *   npx tsx scripts/provision-shop.ts \
 *     --name "Boutique Martin" \
 *     --slug "boutique-martin" \
 *     --email "contact@boutique-martin.fr" \
 *     --admin-email "admin@boutique-martin.fr" \
 *     --lat 48.8566 \
 *     --lng 2.3522
 *
 * Ce script :
 * 1. Crée la boutique en base
 * 2. Crée un utilisateur Supabase Auth pour l'admin
 * 3. Injecte le shop_id dans les app_metadata de l'utilisateur (pour le JWT/RLS)
 * 4. Affiche un résumé
 */

import { createClient } from "@supabase/supabase-js";
import * as readline from "readline";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Variables d'environnement manquantes : NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function parseArgs() {
  const args = process.argv.slice(2);
  const result: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace("--", "").replace(/-([a-z])/g, (_, l) => l.toUpperCase());
    result[key] = args[i + 1];
  }
  return result;
}

async function main() {
  const args = parseArgs();

  const name = args.name;
  const slug = args.slug;
  const adminEmail = args.adminEmail;
  const lat = args.lat ? parseFloat(args.lat) : null;
  const lng = args.lng ? parseFloat(args.lng) : null;

  if (!name || !slug || !adminEmail) {
    console.error("Usage : --name <nom> --slug <slug> --admin-email <email>");
    process.exit(1);
  }

  console.log(`\n🏪 Provisionnement : ${name} (${slug})\n`);

  // 1. Création de la boutique
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .insert({
      name,
      slug,
      admin_email: adminEmail,
      lat,
      lng,
      theme: {},
      visit_reward_threshold: 10,
      visit_cooldown_hours: 3,
    })
    .select("id, name, slug")
    .single();

  if (shopError) {
    if (shopError.code === "23505") {
      console.error(`❌ Le slug "${slug}" est déjà utilisé.`);
    } else {
      console.error("❌ Erreur création boutique:", shopError.message);
    }
    process.exit(1);
  }

  console.log(`✅ Boutique créée : ${shop.name} (ID: ${shop.id})`);

  // 2a. Création du compte admin (gérante)
  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email: adminEmail,
    password: args.adminPassword ?? generateTempPassword(),
    email_confirm: true,
    app_metadata: {
      shop_id: shop.id,
      role: "admin",
    },
  });

  if (authError) {
    // Utilisateur déjà existant : mise à jour des app_metadata
    if (authError.message.includes("already")) {
      console.log(`ℹ️  Utilisateur existant — mise à jour des app_metadata...`);

      const { data: existingUsers } = await admin.auth.admin.listUsers();
      const existingUser = existingUsers?.users?.find((u) => u.email === adminEmail);

      if (existingUser) {
        await admin.auth.admin.updateUserById(existingUser.id, {
          app_metadata: {
            ...existingUser.app_metadata,
            shop_id: shop.id,
            role: "admin",
          },
        });
        console.log(`✅ app_metadata mis à jour pour ${adminEmail}`);
      }
    } else {
      console.error("❌ Erreur création utilisateur:", authError.message);
      process.exit(1);
    }
  } else {
    console.log(`✅ Admin créé : ${adminEmail} (ID: ${authUser.user?.id})`);
  }

  // 2b. Création du compte boutique partagé (vendeuses)
  const sellerEmail = args.sellerEmail ?? `caisse@${slug}.fr`;
  const sellerPassword = args.sellerPassword ?? generateTempPassword();

  const { error: sellerError } = await admin.auth.admin.createUser({
    email: sellerEmail,
    password: sellerPassword,
    email_confirm: true,
    app_metadata: { shop_id: shop.id, role: "seller" },
  });

  if (sellerError && !sellerError.message.includes("already")) {
    console.warn(`⚠️  Compte vendeuse non créé : ${sellerError.message}`);
  } else if (!sellerError) {
    console.log(`✅ Compte boutique créé : ${sellerEmail}`);
  }

  const adminTempPwd = args.adminPassword ?? "(généré aléatoirement — changer immédiatement)";
  const sellerTempPwd = args.sellerPassword ?? sellerPassword;

  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Provisionnement terminé !

Boutique ID  : ${shop.id}
Slug         : ${slug}

Compte ADMIN (gérante)
  Email      : ${adminEmail}
  Mot de passe temporaire : ${adminTempPwd}

Compte BOUTIQUE (vendeuses partagé)
  Email      : ${sellerEmail}
  Mot de passe temporaire : ${sellerTempPwd}

Prochaines étapes :
  1. Changer les mots de passe à la première connexion
  2. Configurer le 2FA (obligatoire au 1er login)
  3. Ajouter les vendeuses dans Paramètres > Équipe
  4. Configurer le thème dans theme.config.ts
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);
}

function generateTempPassword(): string {
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6).toUpperCase() + "!";
}

main().catch(console.error);
