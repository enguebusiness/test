import { Resend } from "resend";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPushNotification, type WebPushSubscription } from "@/lib/push";
import { sendAppleWalletPush } from "@/lib/wallet/apple-push";
import { signOptinToken } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Block {
  type: "title" | "text" | "image" | "cta" | "spacer" | "reward_badge" | "smart_cta";
  id: string;
  [key: string]: unknown;
}

interface CustomerRow {
  id: string;
  email: string;
  first_name: string | null;
  visit_count: number;
  points_balance: number | null;
}

interface SegmentCondition {
  type: "rfm" | "tag";
  value: string;
}

// ─── Resend ───────────────────────────────────────────────────────────────────

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}

function buildFrom(shopName: string): string {
  const email = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
  const name = shopName.trim().replace(/"/g, "'");
  return name ? `"${name}" <${email}>` : email;
}

// ─── Variable injection ───────────────────────────────────────────────────────

function injectVars(text: string, vars: Record<string, string>): string {
  return text
    .replace(/\{firstName\}/g, vars.firstName ?? "")
    .replace(/\{shopName\}/g,  vars.shopName  ?? "")
    .replace(/\{points\}/g,    vars.points    ?? "0")
    .replace(/\{visitCount\}/g, vars.visitCount ?? "0")
    .replace(/\{reward\}/g,    vars.reward    ?? "");
}

// ─── Block → HTML ─────────────────────────────────────────────────────────────

function absoluteUrl(url: string, appUrl: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${appUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

function blockToHtml(block: Block, vars: Record<string, string>, appUrl: string): string {
  switch (block.type) {
    case "title": {
      const b = block as unknown as { level: "h1" | "h2"; text: string; align: string; color: string };
      const size = b.level === "h1" ? "22px" : "17px";
      return `<tr><td style="padding:0 24px 16px;font-family:Arial,sans-serif;font-size:${size};font-weight:700;color:${b.color ?? "#1c1c1e"};text-align:${b.align ?? "left"};">${injectVars(b.text ?? "", vars)}</td></tr>`;
    }
    case "text": {
      const b = block as unknown as { content: string };
      const html = injectVars(b.content ?? "", vars).replace(/\n/g, "<br/>");
      return `<tr><td style="padding:0 24px 16px;font-family:Arial,sans-serif;font-size:15px;color:#1c1c1e;line-height:1.6;">${html}</td></tr>`;
    }
    case "image": {
      const b = block as unknown as { url: string; alt: string; ratio?: "16/9" | "4/3" | "1/1"; zoom?: number; offsetX?: number; offsetY?: number };
      if (!b.url) return "";
      const ratioHeights: Record<string, number> = { "16/9": 338, "4/3": 450, "1/1": 600 };
      const ratio = b.ratio ?? "16/9";
      const height = ratioHeights[ratio] ?? 338;
      const zoom = b.zoom ?? 1;
      const ox = b.offsetX ?? 50;
      const oy = b.offsetY ?? 50;
      // Build crop URL for images served through our proxy
      let src = absoluteUrl(b.url, appUrl);
      if (src.includes("/api/image/")) {
        const sep = src.includes("?") ? "&" : "?";
        src = `${src}${sep}ratio=${ratio.replace("/", ":")}&zoom=${zoom}&ox=${ox}&oy=${oy}`;
      }
      return `<tr><td style="padding:0 0 16px;line-height:0;font-size:0;"><img src="${src}" alt="${b.alt ?? ""}" width="600" height="${height}" style="display:block;width:100%;height:auto;border:0;" /></td></tr>`;
    }
    case "cta": {
      const b = block as unknown as { label: string; url: string; color: string; radius: number; align: string };
      return `<tr><td align="${b.align ?? "center"}" style="padding:0 24px 16px;"><a href="${b.url ?? "#"}" style="display:inline-block;background:${b.color ?? "#5865F2"};color:#fff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:${b.radius ?? 8}px;">${b.label ?? "Voir l'offre"}</a></td></tr>`;
    }
    case "smart_cta": {
      const b = block as unknown as { action: string; label: string; color: string; radius: number; align: string };
      const defaultLabels: Record<string, string> = {
        optin:        "Confirmer mon inscription",
        apple_wallet: "Ajouter à Apple Wallet",
        google_wallet:"Ajouter à Google Wallet",
        web_push:     "Activer les notifications",
      };
      const defaultColors: Record<string, string> = {
        optin: "#22C55E", apple_wallet: "#1C1C1E", google_wallet: "#4285F4", web_push: "#5865F2",
      };
      const token = vars.optinToken ?? "";
      const urlMap: Record<string, string> = {
        optin:        `${appUrl}/api/customers/confirm?token=${token}`,
        apple_wallet: `${appUrl}/api/wallet/apple?token=${token}`,
        google_wallet:`${appUrl}/api/wallet/google?token=${token}`,
        web_push:     `${appUrl}/welcome?token=${token}`,
      };
      const label = b.label || defaultLabels[b.action] || "Cliquez ici";
      const color = b.color || defaultColors[b.action] || "#5865F2";
      const url   = urlMap[b.action] || "#";
      return `<tr><td align="${b.align ?? "center"}" style="padding:0 24px 16px;"><a href="${url}" style="display:inline-block;background:${color};color:#fff;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:${b.radius ?? 8}px;">${label}</a></td></tr>`;
    }
    case "spacer": {
      const b = block as unknown as { height: number };
      return `<tr><td style="height:${b.height ?? 16}px;line-height:${b.height ?? 16}px;font-size:1px;">&nbsp;</td></tr>`;
    }
    case "reward_badge": {
      const b = block as unknown as { text: string; bgColor: string; textColor: string };
      const html = injectVars(b.text ?? "✅ Récompense disponible", vars);
      return `<tr><td style="padding:0 24px 16px;"><table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;"><tr><td style="background:${b.bgColor ?? "#F0FDF4"};border-radius:10px;padding:10px 14px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;color:${b.textColor ?? "#15803D"};">${html}</td></tr></table></td></tr>`;
    }
    default:
      return "";
  }
}

export function buildEmailHtml(blocks: Block[], shopName: string, vars: Record<string, string>, appUrl: string): string {
  const rows = blocks.map(b => blockToHtml(b, vars, appUrl)).join("");
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;">
  <table cellpadding="0" cellspacing="0" width="100%" style="background:#f5f5f5;padding:20px 0;">
    <tr><td align="center">
      <table cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <tr><td style="padding:24px 24px 8px;">&nbsp;</td></tr>
        ${rows}
        <tr><td style="padding:20px 24px 28px;text-align:center;font-family:Arial,sans-serif;font-size:11px;color:#aeaeb2;">
          Vous recevez ce message car vous êtes client(e) de ${shopName}.<br/>
          <a href="{unsubscribeUrl}" style="color:#aeaeb2;">Se désabonner</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ─── Audience resolution ──────────────────────────────────────────────────────

function dates() {
  const now = Date.now();
  return {
    d30:  new Date(now - 30  * 86_400_000).toISOString(),
    d45:  new Date(now - 45  * 86_400_000).toISOString(),
    d60:  new Date(now - 60  * 86_400_000).toISOString(),
    d90:  new Date(now - 90  * 86_400_000).toISOString(),
    d120: new Date(now - 120 * 86_400_000).toISOString(),
    d180: new Date(now - 180 * 86_400_000).toISOString(),
  };
}

type AdminClient = ReturnType<typeof getSupabaseAdminClient>;

async function resolveCustomSegmentIds(admin: AdminClient, shopId: string, customSegId: string): Promise<Set<string>> {
  const { data: shopData } = await (admin as any).from("shops").select("custom_segments").eq("id", shopId).single();
  const segs = (shopData?.custom_segments ?? []) as import("@/app/(admin)/segments/segment-definitions").CustomSegmentDef[];
  const seg = segs.find(s => s.id === customSegId);
  if (!seg || seg.conditions.length === 0) return new Set();

  function daysAgo(n: number) { return new Date(Date.now() - n * 86_400_000).toISOString(); }
  function applyCondition(q: any, cond: import("@/app/(admin)/segments/segment-definitions").CustomCondition) {
    switch (cond.op) {
      case "visit_count_gte":     return q.gte("visit_count", cond.value);
      case "last_visit_lte_days": return q.gte("last_visit_at", daysAgo(cond.value));
      case "last_visit_gte_days": return q.lt("last_visit_at", daysAgo(cond.value));
      case "created_lte_days":    return q.gte("created_at", daysAgo(cond.value));
      case "points_gte":          return q.gte("points_balance", cond.value);
      case "points_lte":          return q.lte("points_balance", cond.value);
      default: return q;
    }
  }
  const baseQ = () => (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);

  if (seg.operator === "and") {
    let q = baseQ();
    for (const cond of seg.conditions) q = applyCondition(q, cond);
    const { data } = await q.limit(5000);
    return new Set((data ?? []).map((r: { id: string }) => r.id));
  }
  // OR
  const sets = await Promise.all(seg.conditions.map(cond => {
    let q = baseQ();
    q = applyCondition(q, cond);
    return q.limit(5000).then((r: { data: { id: string }[] }) => new Set((r.data ?? []).map(x => x.id)));
  }));
  const result = new Set<string>();
  for (const s of sets) s.forEach((id: string) => result.add(id));
  return result;
}

async function idsForSegment(admin: AdminClient, shopId: string, segmentId: string): Promise<Set<string>> {
  if (segmentId.startsWith("custom_segment:")) {
    return resolveCustomSegmentIds(admin, shopId, segmentId.slice("custom_segment:".length));
  }

  const d = dates();
  const base = () => (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);

  let res: { data: { id: string }[] | null };
  switch (segmentId) {
    case "champions":     res = await base().gte("last_visit_at", d.d30).gte("visit_count", 5); break;
    case "actifs":        res = await base().gte("last_visit_at", d.d60).gte("visit_count", 3); break;
    case "nouveaux":      res = await base().gte("created_at", d.d30); break;
    case "a_risque":      res = await base().gte("visit_count", 3).lt("last_visit_at", d.d60).gte("last_visit_at", d.d90); break;
    case "fantomes":      res = await base().eq("visit_count", 1).lt("last_visit_at", d.d180); break;
    case "a_relancer":    res = await base().lt("last_visit_at", d.d45).gte("last_visit_at", d.d120); break;
    case "perdus":
    case "perdu":         res = await base().lt("last_visit_at", d.d120); break;
    case "proches_graal": {
      const { data: rw } = await (admin as any).from("loyalty_rewards").select("points_cost").eq("shop_id", shopId).eq("active", true).order("points_cost", { ascending: true }).limit(1);
      const min: number = (rw?.[0] as any)?.points_cost ?? 0;
      if (!min) return new Set();
      res = await (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null).gte("points_balance", Math.floor(min * 0.8)).lt("points_balance", min);
      break;
    }
    case "anniversaire_imminent": {
      const days: string[] = [];
      for (let i = 0; i < 7; i++) {
        const d2 = new Date(Date.now() + i * 86_400_000);
        days.push(`${String(d2.getMonth() + 1).padStart(2, "0")}-${String(d2.getDate()).padStart(2, "0")}`);
      }
      res = await (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null).in("birth_month_day", days);
      break;
    }
    case "sans_wallet":
      res = await (admin as any).from("customers").select("id").eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null).is("apple_push_token", null).is("google_wallet_object_id", null);
      break;
    default:
      res = await base(); break;
  }
  return new Set((res.data ?? []).map(r => r.id));
}

async function idsForTag(admin: AdminClient, shopId: string, tag: string): Promise<Set<string>> {
  const { data } = await (admin as any).from("visits").select("customer_id").eq("shop_id", shopId).contains("tags", [tag]);
  return new Set((data ?? []).map((r: { customer_id: string }) => r.customer_id));
}

function intersect(sets: Set<string>[]): Set<string> {
  if (!sets.length) return new Set();
  return sets.reduce((acc, s) => new Set([...acc].filter(id => s.has(id))));
}
function union(sets: Set<string>[]): Set<string> {
  const out = new Set<string>();
  for (const s of sets) s.forEach(id => out.add(id));
  return out;
}

async function resolveAudience(admin: AdminClient, shopId: string, campaign: {
  segment_type: string | null;
  segment_rules: { conditions?: SegmentCondition[]; operators?: ("and" | "or")[]; operator?: "and" | "or" } | null;
}): Promise<string[]> {
  const { segment_type, segment_rules } = campaign;

  // Ciblage de clients spécifiques (IDs directs)
  if (segment_type === "specific" && (segment_rules as any)?.customer_ids?.length) {
    return (segment_rules as any).customer_ids as string[];
  }

  // Compound custom audience
  if (segment_type === "custom" && segment_rules?.conditions?.length) {
    const { conditions, operators, operator: globalOp } = segment_rules;
    const sets = await Promise.all(conditions.map(c =>
      c.type === "tag" ? idsForTag(admin, shopId, c.value) : idsForSegment(admin, shopId, c.value)
    ));
    // Per-gap operators: use OR between two conditions if the gap operator is "or"
    if (operators && operators.length === sets.length - 1) {
      let result = sets[0];
      for (let i = 1; i < sets.length; i++) {
        result = operators[i - 1] === "or" ? union([result, sets[i]]) : intersect([result, sets[i]]);
      }
      return [...result];
    }
    // Fallback: global operator
    const op = globalOp === "or" ? "or" : "and";
    return [...(op === "or" ? union(sets) : intersect(sets))];
  }

  // Single RFM segment
  if (segment_type && segment_type !== "tous") {
    return [...(await idsForSegment(admin, shopId, segment_type))];
  }

  // tous → all opted-in
  const { data } = await (admin as any)
    .from("customers").select("id")
    .eq("shop_id", shopId).eq("opted_in", true).is("unsubscribed_at", null);
  return (data ?? []).map((r: { id: string }) => r.id);
}

// ─── Main dispatch ────────────────────────────────────────────────────────────

const BATCH = 50;

export async function dispatchCampaign(campaignId: string, shopId: string): Promise<{ sent: number; skipped: number }> {
  const admin = getSupabaseAdminClient();

  // Fetch campaign
  const { data: campaign } = await (admin as any)
    .from("campaigns")
    .select("id, name, offer, channels, segment_type, segment_rules, sent_at")
    .eq("id", campaignId)
    .eq("shop_id", shopId)
    .single();

  if (!campaign) throw new Error("Campagne introuvable");
  if (campaign.sent_at) return { sent: 0, skipped: 0 }; // already sent

  const offer = (campaign.offer ?? {}) as {
    // Nouveau format
    email?: { blocks?: Block[] };
    apple_push?: { title: string; body: string };
    web_push?: { title: string; body: string };
    // Ancien format (compat)
    mode?: string;
    blocks?: Block[];
    pushTitle?: string;
    pushBody?: string;
  };

  // Normaliser vers le nouveau format
  const emailContent: Block[] | null = (() => {
    if (offer.email?.blocks?.length) return offer.email.blocks;
    if ((offer.mode === "email" || offer.mode === "both") && offer.blocks?.length) return offer.blocks;
    return null;
  })();
  const applePushContent: { title: string; body: string } | null = offer.apple_push ?? null;
  const webPushContent: { title: string; body: string } | null = offer.web_push ?? null;

  if (!emailContent && !applePushContent && !webPushContent) return { sent: 0, skipped: 0 };

  // Fetch shop info
  const { data: shop } = await admin.from("shops").select("name, loyalty_mode").eq("id", shopId).single();
  const shopName = (shop as { name?: string } | null)?.name ?? "Ma Boutique";
  const loyaltyMode: "visits" | "points" = (shop as any)?.loyalty_mode === "points" ? "points" : "visits";
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

  // Resolve audience
  const audienceIds = await resolveAudience(admin, shopId, campaign);
  if (!audienceIds.length) return { sent: 0, skipped: 0 };

  // Fetch customer details in chunks to avoid URL limits
  type FullCustomerRow = CustomerRow & { apple_push_token: string | null };
  let customers: FullCustomerRow[] = [];
  for (let i = 0; i < audienceIds.length; i += 500) {
    const chunk = audienceIds.slice(i, i + 500);
    const { data } = await (admin as any)
      .from("customers")
      .select("id, email, first_name, visit_count, points_balance, apple_push_token")
      .in("id", chunk)
      .eq("shop_id", shopId)
      .eq("opted_in", true)
      .is("unsubscribed_at", null);
    customers = customers.concat(data ?? []);
  }

  if (!customers.length) return { sent: 0, skipped: 0 };

  // Web push: récupérer les subscriptions pour tous les clients de l'audience
  type PushSub = { customer_id: string; endpoint: string; p256dh: string; auth: string };
  const webPushSubMap = new Map<string, PushSub[]>();
  if (webPushContent) {
    for (let i = 0; i < customers.length; i += 500) {
      const chunk = customers.slice(i, i + 500).map(c => c.id);
      const { data } = await (admin as any)
        .from("push_subscriptions")
        .select("customer_id, endpoint, p256dh, auth")
        .in("customer_id", chunk)
        .eq("shop_id", shopId);
      for (const sub of (data ?? []) as PushSub[]) {
        if (!webPushSubMap.has(sub.customer_id)) webPushSubMap.set(sub.customer_id, []);
        webPushSubMap.get(sub.customer_id)!.push(sub);
      }
    }
  }

  const resend = getResend();
  const from = buildFrom(shopName);
  const subject = campaign.name as string;

  let sent = 0;

  // ── Email ─────────────────────────────────────────────────────────────────
  if (emailContent) {
    const emailCustomers = customers.filter(c => !!c.email);

    // Pré-générer les tokens opt-in par client (nécessaires pour les smart_cta blocks)
    const optinSecret = process.env.OPTIN_SECRET ?? "";
    const optinTokenMap = new Map<string, string>();
    await Promise.all(emailCustomers.map(async c => {
      const token = await signOptinToken(shopId, c.email, optinSecret).catch(() => "");
      optinTokenMap.set(c.id, token);
    }));

    for (let i = 0; i < emailCustomers.length; i += BATCH) {
      const batch = emailCustomers.slice(i, i + BATCH);
      const emails = batch.map(c => {
        const loyaltyBalance = loyaltyMode === "visits"
          ? String(c.visit_count ?? 0)
          : String(c.points_balance ?? 0);
        const vars = {
          firstName:  c.first_name ?? "",
          shopName,
          points:     loyaltyBalance,
          visitCount: String(c.visit_count ?? 0),
          reward:     "",
          optinToken: optinTokenMap.get(c.id) ?? "",
          unsubscribeUrl: `${appUrl}/unsubscribe?cid=${c.id}`,
        };
        return {
          from,
          to: c.email,
          subject,
          html: buildEmailHtml(emailContent, shopName, vars, appUrl).replace(/\{unsubscribeUrl\}/g, vars.unsubscribeUrl),
        };
      });

      try {
        const result = await resend.batch.send(emails);
        const resultData = (result as unknown as { data?: { id: string }[] }).data;
        if (resultData) {
          sent += resultData.length;
          const sends = resultData
            .map((r: { id: string }, idx: number) => ({
              campaign_id: campaignId,
              shop_id:     shopId,
              customer_id: batch[idx].id,
              resend_id:   r.id,
            }))
            .filter((s: { resend_id: string }) => s.resend_id);
          if (sends.length) await (admin as any).from("campaign_sends").insert(sends);
        } else {
          sent += batch.length;
        }
      } catch (e) {
        console.error("[dispatchCampaign] email batch error", e);
      }
    }
  }

  // ── Apple Wallet push ─────────────────────────────────────────────────────
  if (applePushContent) {
    const appleCustomers = customers.filter(c => !!c.apple_push_token);
    console.log(`[dispatchCampaign] Apple push → ${appleCustomers.length} clients`);
    let appleCount = 0;
    for (const c of appleCustomers) {
      const ok = await sendAppleWalletPush(c.apple_push_token!);
      if (ok) { appleCount++; sent++; }
    }
    console.log(`[dispatchCampaign] Apple push envoyé: ${appleCount}/${appleCustomers.length}`);
  }

  // ── Web push ──────────────────────────────────────────────────────────────
  if (webPushContent && webPushSubMap.size > 0) {
    const title = injectVars(webPushContent.title, { firstName: "", shopName, points: "0", visitCount: "0", reward: "", unsubscribeUrl: "" });
    const body  = injectVars(webPushContent.body,  { firstName: "", shopName, points: "0", visitCount: "0", reward: "", unsubscribeUrl: "" });
    const expiredEndpoints: string[] = [];

    for (const c of customers) {
      const subs = webPushSubMap.get(c.id);
      if (!subs?.length) continue;
      // Priorité : si ce client a déjà reçu Apple push, passer (éviter double notification push)
      if (applePushContent && !!c.apple_push_token) continue;

      // Injecter les variables perso
      const personalVars = {
        firstName: c.first_name ?? "",
        shopName,
        points: loyaltyMode === "visits" ? String(c.visit_count ?? 0) : String(c.points_balance ?? 0),
        visitCount: String(c.visit_count ?? 0),
        reward: "",
        unsubscribeUrl: "",
      };
      const personalTitle = injectVars(webPushContent.title, personalVars);
      const personalBody  = injectVars(webPushContent.body,  personalVars);

      for (const sub of subs) {
        const subscription: WebPushSubscription = {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        };
        try {
          const ok = await sendPushNotification(subscription, {
            title: personalTitle,
            body:  personalBody,
            icon:  "/icon-192.png",
            url:   appUrl,
          });
          if (ok) { sent++; }
          else { expiredEndpoints.push(sub.endpoint); }
        } catch (e) {
          console.error("[dispatchCampaign] web push error", e);
        }
      }
    }

    // Nettoyer les subscriptions expirées (410/404 de web-push)
    if (expiredEndpoints.length > 0) {
      await (admin as any)
        .from("push_subscriptions")
        .delete()
        .in("endpoint", expiredEndpoints)
        .eq("shop_id", shopId);
    }
  }

  // Mark campaign as sent
  await (admin as any)
    .from("campaigns")
    .update({
      sent_at: new Date().toISOString(),
      status: "completed",
      stats: { sent, opened: 0, clicked: 0, redeemed: 0, revenue_cents: 0 },
    })
    .eq("id", campaignId)
    .eq("shop_id", shopId);

  return { sent, skipped: customers.length - sent };
}
