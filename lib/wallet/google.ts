import { GoogleAuth } from "google-auth-library";
import type { Shop } from "@/types/database";
import { getAppUrl } from "@/lib/utils";

const GOOGLE_WALLET_BASE = "https://walletobjects.googleapis.com/walletobjects/v1";
const ISSUER_ID = process.env.GOOGLE_WALLET_ISSUER_ID!;

/**
 * Identifiant de la classe globale unique partagée par toutes les boutiques.
 * Une seule classe = une seule review Google.
 * Les données boutique (couleur, image, nom) passent au niveau de l'objet.
 */
const GLOBAL_CLASS_ID = () => `${ISSUER_ID}.recurrence_loyalty_v1`;

interface CustomerForWallet {
  id: string;
  first_name: string | null;
  email: string;
  google_wallet_object_id: string | null;
}

function getServiceAccount() {
  return JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
}

function getGoogleAuth() {
  return new GoogleAuth({
    credentials: getServiceAccount(),
    scopes: ["https://www.googleapis.com/auth/wallet_object.issuer"],
  });
}

function toAbsoluteUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${getAppUrl()}${url.startsWith("/") ? "" : "/"}${url}`;
}

function shopWalletFields(shop: Shop) {
  const s = shop as any;
  const themeJson = shop.theme as Record<string, unknown> | null;
  const discountPct = (themeJson?.rewardDiscountPct as number | undefined) ?? (s.visit_reward_discount_pct as number | undefined) ?? 20;
  const rewardType = (s.reward_type as string | undefined) ?? "voucher_pct";
  const rewardLabelCustom = s.reward_label as string | null | undefined;
  const rewardText = rewardType === "gift"
    ? (rewardLabelCustom ?? "Cadeau offert")
    : rewardType === "voucher_fixed"
    ? (rewardLabelCustom ?? "Bon de réduction")
    : `-${discountPct}% sur votre prochaine visite`;
  return {
    bgColor:     (s.wallet_bg_color as string | undefined) ?? "#1a1a2e",
    logoUrl:     toAbsoluteUrl(s.wallet_logo_url) ?? process.env.GOOGLE_WALLET_LOGO_URL ?? null,
    stripUrl:    toAbsoluteUrl(s.wallet_strip_url),
    programName: (s.wallet_program_name as string | undefined) ?? shop.name,
    discountPct,
    rewardText,
  };
}

function progressBar(count: number, threshold: number): string {
  const bars = 10;
  const filled = Math.min(bars, Math.round((count % threshold) / threshold * bars));
  return "▓".repeat(filled) + "░".repeat(bars - filled) + `  ${count % threshold}/${threshold}`;
}

/**
 * Garantit l'existence de la classe globale unique.
 * Appelée une fois par requête — idempotente (ne fait rien si la classe existe déjà).
 * Aucune mise à jour de la classe existante pour ne pas déclencher une re-review.
 */
export async function ensureGlobalClass(): Promise<string> {
  const classId = GLOBAL_CLASS_ID();
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;

  try {
    await client.request({ url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`, method: "GET" });
    return classId; // existe déjà
  } catch (err: any) {
    if (err?.response?.status !== 404) throw err;
  }

  const platformLogoUrl = process.env.GOOGLE_WALLET_LOGO_URL;
  if (!platformLogoUrl) throw new Error("GOOGLE_WALLET_LOGO_URL requis pour créer la classe Google Wallet");

  await client.request({
    url: `${GOOGLE_WALLET_BASE}/loyaltyClass`,
    method: "POST",
    data: {
      id: classId,
      issuerName: "Récurrence",
      programName: "Fidélité",
      programLogo: {
        sourceUri: { uri: platformLogoUrl },
        contentDescription: { defaultValue: { language: "fr-FR", value: "Récurrence" } },
      },
      rewardsTierLabel: "Visites",
      rewardsTier: "Programme fidélité",
      hexBackgroundColor: "#5865F2",
      reviewStatus: "UNDER_REVIEW",
    },
  });

  return classId;
}

/** @deprecated Utiliser ensureGlobalClass() — conservé pour compatibilité ascendante */
export async function upsertLoyaltyClass(_shop: Shop): Promise<string> {
  return ensureGlobalClass();
}

/**
 * Crée ou met à jour un LoyaltyObject pour un client.
 * Retourne un JWT permettant de générer le lien "Ajouter à Google Wallet".
 */
export async function generateGoogleWalletUrl(
  customer: CustomerForWallet,
  shop: Shop,
  visitCount: number,
  pointsBalance: number,
  activeVoucherLabel?: string | null
): Promise<string> {
  const serviceAccount = getServiceAccount();
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const classId = GLOBAL_CLASS_ID();
  const objectId = `${ISSUER_ID}.${customer.id}`;
  const s = shop as any;
  const loyaltyMode: "points" | "visits" = s.loyalty_mode === "points" ? "points" : "visits";
  const threshold = shop.visit_reward_threshold ?? 10;
  const { bgColor: primaryColor, logoUrl, stripUrl, programName, discountPct, rewardText } = shopWalletFields(shop);
  const isRewardReady = loyaltyMode === "visits" && visitCount > 0 && visitCount % threshold === 0;

  // Valeur affichée dans loyaltyPoints
  const balanceString = loyaltyMode === "points"
    ? `${pointsBalance} pt${pointsBalance > 1 ? "s" : ""}`
    : isRewardReady ? `REMISE -${discountPct}%` : `${visitCount} visite${visitCount > 1 ? "s" : ""}`;
  const balanceLabel = loyaltyMode === "points" ? "Points fidélité" : isRewardReady ? "Remise disponible !" : "Fidélité";

  const textModulesData: { header: string; body: string; id: string }[] = [];

  textModulesData.push({ header: "BOUTIQUE", body: programName, id: "shop_name" });

  if (activeVoucherLabel) {
    textModulesData.push({ header: "🎁 Cadeau disponible", body: activeVoucherLabel, id: "active_voucher" });
  }

  if (loyaltyMode === "points") {
    textModulesData.push({ header: "Programme de points", body: `1€ dépensé = 1 point`, id: "reward_info" });
  } else {
    textModulesData.push({
      header: isRewardReady ? "Remise disponible !" : "Progression",
      body: isRewardReady ? `Présentez ce pass en boutique pour votre remise -${discountPct}%` : progressBar(visitCount, threshold),
      id: "reward_info",
    });
    if (!isRewardReady) {
      textModulesData.push({ header: `Votre récompense à ${threshold} visites`, body: rewardText, id: "reward_desc" });
    }
  }

  const loyaltyObject: Record<string, unknown> = {
    id: objectId,
    classId,
    state: "ACTIVE",
    accountId: customer.id,
    accountName: customer.first_name ?? customer.email,
    loyaltyPoints: {
      balance: { string: balanceString },
      label: balanceLabel,
    },
    textModulesData,
    barcode: {
      type: "QR_CODE",
      value: customer.id,
      alternateText: customer.id.substring(0, 8).toUpperCase(),
    },
    hexBackgroundColor: primaryColor,
  };

  // Logo de la boutique — défini au niveau de l'objet pour varier par boutique
  if (logoUrl) {
    loyaltyObject.logo = {
      sourceUri: { uri: logoUrl },
      contentDescription: { defaultValue: { language: "fr-FR", value: programName } },
    };
  }

  // Bannière (strip) de la boutique en heroImage si disponible
  if (stripUrl) {
    loyaltyObject.heroImage = {
      sourceUri: { uri: stripUrl },
      contentDescription: { defaultValue: { language: "fr-FR", value: programName } },
    };
  } else if (logoUrl) {
    // Fallback : logo aussi en heroImage pour un rendu visuel plus riche
    loyaltyObject.heroImage = {
      sourceUri: { uri: logoUrl },
      contentDescription: { defaultValue: { language: "fr-FR", value: programName } },
    };
  }

  // Upsert de l'objet Wallet
  try {
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyObject/${objectId}`,
      method: "GET",
    });
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyObject/${objectId}`,
      method: "PUT",
      data: loyaltyObject,
    });
  } catch (err: any) {
    if (err?.response?.status === 404) {
      await client.request({
        url: `${GOOGLE_WALLET_BASE}/loyaltyObject`,
        method: "POST",
        data: loyaltyObject,
      });
    } else {
      throw err;
    }
  }

  // Génération du JWT "Save to Google Wallet"
  const claims = {
    iss: serviceAccount.client_email,
    aud: "google",
    origins: [process.env.NEXT_PUBLIC_APP_URL!],
    typ: "savetowallet",
    payload: { loyaltyObjects: [{ id: objectId }] },
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  // Signature du JWT avec la clé privée du service account
  const crypto = await import("crypto");
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(`${header}.${payload}`)
    .sign(serviceAccount.private_key, "base64url");

  const jwt = `${header}.${payload}.${signature}`;
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

/**
 * Met à jour le solde de points, le texte et le cadeau actif d'un LoyaltyObject.
 */
export async function updateGoogleWalletPoints(
  customerId: string,
  _shopId: string,
  visitCount: number,
  pointsBalance: number,
  loyaltyMode: "visits" | "points" = "visits",
  threshold = 10,
  discountPct = 20,
  activeVoucherLabel?: string | null,
  bgColor?: string | null,
  rewardText?: string | null
) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const objectId = `${ISSUER_ID}.${customerId}`;
  const isRewardReady = loyaltyMode === "visits" && visitCount > 0 && visitCount % threshold === 0;

  const balanceString = loyaltyMode === "points"
    ? `${pointsBalance} pt${pointsBalance > 1 ? "s" : ""}`
    : isRewardReady ? `REMISE -${discountPct}%` : `${visitCount} visite${visitCount > 1 ? "s" : ""}`;
  const balanceLabel = loyaltyMode === "points" ? "Points fidélité" : isRewardReady ? "Remise disponible !" : "Fidélité";

  const textModulesData: { header: string; body: string; id: string }[] = [];

  if (activeVoucherLabel) {
    textModulesData.push({ header: "🎁 Cadeau disponible", body: activeVoucherLabel, id: "active_voucher" });
  }

  if (loyaltyMode === "points") {
    textModulesData.push({ header: "Programme de points", body: "1€ dépensé = 1 point", id: "reward_info" });
  } else {
    textModulesData.push({
      header: isRewardReady ? "Remise disponible !" : "Progression",
      body: isRewardReady ? `Présentez ce pass en boutique pour votre remise -${discountPct}%` : progressBar(visitCount, threshold),
      id: "reward_info",
    });
    if (!isRewardReady && rewardText) {
      textModulesData.push({ header: `Votre récompense à ${threshold} visites`, body: rewardText, id: "reward_desc" });
    }
  }

  const patchData: Record<string, unknown> = {
    loyaltyPoints: { balance: { string: balanceString }, label: balanceLabel },
    textModulesData,
  };
  if (bgColor) patchData.hexBackgroundColor = bgColor;

  await client.request({
    url: `${GOOGLE_WALLET_BASE}/loyaltyObject/${objectId}`,
    method: "PATCH",
    data: patchData,
  });
}
