/**
 * Envoie un lien magique de connexion à un admin.
 *
 * Usage :
 *   npx tsx scripts/send-magic-link.ts --email admin@boutique.fr
 */

import { createClient } from "@supabase/supabase-js";

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function main() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf("--email");
  const email = emailIdx !== -1 ? args[emailIdx + 1] : null;

  if (!email) {
    console.error("Usage : --email <adresse>");
    process.exit(1);
  }

  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });

  if (error) {
    console.error("❌ Erreur:", error.message);
    process.exit(1);
  }

  console.log(`✅ Lien magique généré pour ${email}:`);
  console.log(data?.properties?.action_link);
}

main().catch(console.error);
