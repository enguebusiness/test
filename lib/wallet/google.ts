import { GoogleAuth } from "google-auth-library";
import type { Shop } from "@/types/database";

const GOOGLE_WALLET_BASE = "https://walletobjects.googleapis.com/walletobjects/v1";
const ISSUER_ID = process.env.GOOGLE_WALLET_ISSUER_ID!;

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

/**
 * Crée ou met à jour la LoyaltyClass pour une boutique (une seule fois par shop).
 * Sur mise à jour : PATCH uniquement les champs visuels, sans toucher reviewStatus.
 */
export async function upsertLoyaltyClass(shop: Shop) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const classId = `${ISSUER_ID}.${shop.id}`;
  const themeJson = shop.theme as Record<string, unknown> | null;
  const primaryColor = (themeJson?.primaryColor as string | undefined) ?? "#1a1a2e";

  const themeJson2 = shop.theme as Record<string, unknown> | null;
  const logoUrl =
    (themeJson2?.logoUrl as string | undefined) ??
    process.env.GOOGLE_WALLET_LOGO_URL ??
    null;
  if (!logoUrl) throw new Error("GOOGLE_WALLET_LOGO_URL non configuré (requis par Google Wallet)");
  const programLogo = {
    sourceUri: { uri: logoUrl },
    contentDescription: { defaultValue: { language: "fr-FR", value: shop.name } },
  };

  const classBase = {
    issuerName: shop.name,
    programName: shop.name,
    programLogo,
    rewardsTierLabel: "Visites",
    rewardsTier: "Fidélité",
    hexBackgroundColor: primaryColor,
  };

  try {
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`,
      method: "GET",
    });
    // Mise à jour partielle : ne pas écraser reviewStatus
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`,
      method: "PATCH",
      data: classBase,
    });
  } catch (err: any) {
    if (err?.response?.status === 404) {
      await client.request({
        url: `${GOOGLE_WALLET_BASE}/loyaltyClass`,
        method: "POST",
        data: { id: classId, ...classBase, reviewStatus: "UNDER_REVIEW" },
      });
    } else {
      throw err;
    }
  }

  return classId;
}

/**
 * Crée ou met à jour un LoyaltyObject pour un client.
 * Retourne un JWT permettant de générer le lien "Ajouter à Google Wallet".
 */
export async function generateGoogleWalletUrl(
  customer: CustomerForWallet,
  shop: Shop,
  visitCount: number,
  activeVoucherLabel?: string | null
): Promise<string> {
  const serviceAccount = getServiceAccount();
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const classId = `${ISSUER_ID}.${shop.id}`;
  const objectId = `${ISSUER_ID}.${customer.id}`;
  const threshold = shop.visit_reward_threshold ?? 10;
  const themeJson = shop.theme as Record<string, unknown> | null;
  const discountPct = (themeJson?.rewardDiscountPct as number | undefined) ?? 20;
  const primaryColor = (themeJson?.primaryColor as string | undefined) ?? "#1a1a2e";
  const remaining = threshold - (visitCount % threshold);
  const isRewardReady = visitCount > 0 && visitCount % threshold === 0;

  const textModulesData: { header: string; body: string; id: string }[] = [];

  if (activeVoucherLabel) {
    textModulesData.push({
      header: "🎁 Cadeau disponible",
      body: activeVoucherLabel,
      id: "active_voucher",
    });
  }

  textModulesData.push({
    header: isRewardReady ? "Remise disponible !" : "Prochaine récompense",
    body: isRewardReady
      ? `Présentez ce pass en boutique pour votre remise -${discountPct}%`
      : `Plus que ${remaining} visite${remaining > 1 ? "s" : ""} avant votre remise -${discountPct}%`,
    id: "reward_info",
  });

  const loyaltyObject = {
    id: objectId,
    classId,
    state: "ACTIVE",
    accountId: customer.id,
    accountName: customer.first_name ?? customer.email,
    loyaltyPoints: {
      balance: {
        string: isRewardReady
          ? `REMISE -${discountPct}%`
          : `${visitCount} visite${visitCount > 1 ? "s" : ""}`,
      },
      label: isRewardReady ? "Remise disponible !" : "Fidélité",
    },
    textModulesData,
    barcode: {
      type: "QR_CODE",
      value: customer.id,
      alternateText: customer.id.substring(0, 8).toUpperCase(),
    },
    hexBackgroundColor: primaryColor,
  };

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
  threshold = 10,
  discountPct = 20,
  activeVoucherLabel?: string | null
) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const objectId = `${ISSUER_ID}.${customerId}`;
  const remaining = threshold - (visitCount % threshold);
  const isRewardReady = visitCount > 0 && visitCount % threshold === 0;

  const textModulesData: { header: string; body: string; id: string }[] = [];

  if (activeVoucherLabel) {
    textModulesData.push({
      header: "🎁 Cadeau disponible",
      body: activeVoucherLabel,
      id: "active_voucher",
    });
  }

  textModulesData.push({
    header: isRewardReady ? "Remise disponible !" : "Prochaine récompense",
    body: isRewardReady
      ? `Présentez ce pass en boutique pour votre remise -${discountPct}%`
      : `Plus que ${remaining} visite${remaining > 1 ? "s" : ""} avant votre remise -${discountPct}%`,
    id: "reward_info",
  });

  await client.request({
    url: `${GOOGLE_WALLET_BASE}/loyaltyObject/${objectId}`,
    method: "PATCH",
    data: {
      loyaltyPoints: {
        balance: {
          string: isRewardReady
            ? `REMISE -${discountPct}%`
            : `${visitCount} visite${visitCount > 1 ? "s" : ""}`,
        },
        label: isRewardReady ? "Remise disponible !" : "Fidélité",
      },
      textModulesData,
    },
  });
}
