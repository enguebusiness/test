/**
 * Edge Function : Rapport mensuel automatique
 *
 * Déclenchement : Cron via Supabase (pg_cron)
 * Schedule : 0 8 1 * *  (1er du mois à 8h UTC)
 *
 * Pour configurer dans Supabase Dashboard :
 * Database → Extensions → pg_cron → Enable
 * Puis créer le job :
 *   SELECT cron.schedule(
 *     'monthly-report',
 *     '0 8 1 * *',
 *     $$
 *     SELECT net.http_post(
 *       url := 'https://<project>.functions.supabase.co/monthly-report',
 *       headers := '{"Authorization": "Bearer <service_role_key>"}'::jsonb
 *     );
 *     $$
 *   );
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@3";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const resend = new Resend(Deno.env.get("RESEND_API_KEY")!);

Deno.serve(async (req) => {
  // Vérification du token d'authentification
  const authHeader = req.headers.get("Authorization");
  if (authHeader !== `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`) {
    return new Response("Non autorisé", { status: 401 });
  }

  // Période : mois précédent
  const now = new Date();
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();
  const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(
    new Date(now.getFullYear(), now.getMonth() - 1, 1)
  );

  // Récupération de toutes les boutiques
  const { data: shops, error: shopsError } = await supabase.from("shops").select("*");
  if (shopsError || !shops) {
    return new Response("Erreur shops", { status: 500 });
  }

  const results = await Promise.allSettled(
    shops.map(async (shop) => {
      // Métriques du mois précédent
      const [customersRes, visitsRes, issuedRes, redeemedRes] = await Promise.all([
        supabase
          .from("customers")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shop.id)
          .gte("created_at", startOfLastMonth)
          .lte("created_at", endOfLastMonth),
        supabase
          .from("visits")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shop.id)
          .gte("created_at", startOfLastMonth)
          .lte("created_at", endOfLastMonth),
        supabase
          .from("vouchers")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shop.id)
          .gte("issued_at", startOfLastMonth)
          .lte("issued_at", endOfLastMonth),
        supabase
          .from("vouchers")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shop.id)
          .gte("redeemed_at", startOfLastMonth)
          .lte("redeemed_at", endOfLastMonth),
      ]);

      const newCustomers = customersRes.count ?? 0;
      const totalVisits = visitsRes.count ?? 0;
      const vouchersIssued = issuedRes.count ?? 0;
      const vouchersRedeemed = redeemedRes.count ?? 0;
      const redemptionRate = vouchersIssued > 0
        ? Math.round((vouchersRedeemed / vouchersIssued) * 100)
        : 0;

      // Génération du HTML du rapport
      const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><style>
body { font-family: -apple-system, sans-serif; background: #fafaf8; margin: 0; padding: 40px 20px; }
.container { max-width: 560px; margin: 0 auto; background: white; border-radius: 4px; border: 1px solid #e5e5e5; overflow: hidden; }
.header { background: #1a1a2e; padding: 28px 40px; }
.brand { color: #e8c547; font-size: 18px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; margin: 0; }
.content { padding: 32px 40px; }
.title { font-size: 22px; font-weight: 700; color: #1a1a2e; margin: 0 0 4px; }
.subtitle { font-size: 14px; color: #999; margin: 0 0 32px; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
.metric { background: #fafaf8; border: 1px solid #e5e5e5; border-radius: 4px; padding: 20px; text-align: center; }
.metric-value { font-size: 36px; font-weight: 800; color: #1a1a2e; margin: 0 0 4px; line-height: 1; }
.metric-label { font-size: 11px; color: #999; text-transform: uppercase; letter-spacing: 0.06em; margin: 0; }
.footer { padding: 24px 40px; border-top: 1px solid #e5e5e5; }
.footer-text { font-size: 12px; color: #999; margin: 4px 0; }
</style></head>
<body>
<div class="container">
  <div class="header"><p class="brand">${shop.name}</p></div>
  <div class="content">
    <h1 class="title">Rapport mensuel</h1>
    <p class="subtitle">${monthLabel}</p>
    <div class="grid">
      <div class="metric">
        <p class="metric-value">${newCustomers}</p>
        <p class="metric-label">Nouveaux clients</p>
      </div>
      <div class="metric">
        <p class="metric-value">${totalVisits}</p>
        <p class="metric-label">Visites</p>
      </div>
    </div>
    <div class="grid">
      <div class="metric">
        <p class="metric-value">${vouchersIssued}</p>
        <p class="metric-label">Bons émis</p>
      </div>
      <div class="metric">
        <p class="metric-value">${redemptionRate}%</p>
        <p class="metric-label">Taux d'utilisation</p>
      </div>
    </div>
  </div>
  <div class="footer">
    <p class="footer-text">Rapport généré automatiquement le 1er du mois. Données : ${monthLabel}.</p>
    <p class="footer-text">© ${now.getFullYear()} ${shop.name} — Récurrence par Hooklab</p>
  </div>
</div>
</body></html>`;

      await resend.emails.send({
        from: Deno.env.get("RESEND_FROM_EMAIL") ?? "noreply@hooklab.fr",
        to: shop.admin_email,
        subject: `${shop.name} — Rapport de fidélité ${monthLabel}`,
        html,
      });

      return { shop: shop.name, sent: true };
    })
  );

  const sent = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  console.log(`Rapports mensuels : ${sent} envoyés, ${failed} échecs`);

  return new Response(
    JSON.stringify({ sent, failed, month: monthLabel }),
    { headers: { "Content-Type": "application/json" } }
  );
});
