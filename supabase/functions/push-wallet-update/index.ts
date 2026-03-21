/**
 * Edge Function : Mise à jour push des passes Apple Wallet
 *
 * Déclenchée via Database Webhook sur INSERT dans la table visits.
 * Configure dans Supabase Dashboard :
 * Database → Webhooks → Créer webhook :
 *   - Table : visits
 *   - Event : INSERT
 *   - URL : https://<project>.functions.supabase.co/push-wallet-update
 *
 * Apple Wallet push flow :
 * 1. Client télécharge le pass → Apple enregistre le pushToken via /api/wallet/apple/push
 * 2. Après chaque visite, on envoie une notification APNs vide
 * 3. Apple refait un GET sur webServiceURL/latest-pass → nouveau .pkpass
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

Deno.serve(async (req) => {
  try {
    const payload = await req.json();

    // Le webhook Supabase envoie { type: 'INSERT', record: {...} }
    if (payload.type !== "INSERT" || !payload.record) {
      return new Response("Ignoré", { status: 200 });
    }

    const visit = payload.record as {
      customer_id: string;
      shop_id: string;
      visit_count: number;
    };

    // Récupération du token push Apple du client
    const { data: customer } = await supabase
      .from("customers")
      .select("apple_push_token")
      .eq("id", visit.customer_id)
      .single();

    if (!customer?.apple_push_token) {
      // Pas de wallet Apple enregistré, rien à faire
      return new Response("Pas de push token", { status: 200 });
    }

    // Envoi de la notification APNs
    // Note : En production, utiliser le certificat APNs ou une clé .p8
    // Ici on log uniquement ; l'implémentation complète nécessite jose pour JWT APNs
    console.log(`Push wallet update pour customer ${visit.customer_id}, visite ${visit.visit_count}`);

    // TODO : Implémenter l'envoi APNs avec :
    // const apnsJwt = await buildApnsJwt(keyId, teamId, privateKey);
    // await fetch(`https://api.push.apple.com/3/device/${pushToken}`, {
    //   method: 'POST',
    //   headers: {
    //     'authorization': `bearer ${apnsJwt}`,
    //     'apns-topic': `${passTypeIdentifier}.voip`,
    //     'apns-push-type': 'background',
    //   },
    //   body: JSON.stringify({}),
    // });

    return new Response(JSON.stringify({ ok: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[push-wallet-update]", err);
    return new Response("Erreur", { status: 500 });
  }
});
