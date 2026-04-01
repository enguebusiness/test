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
    bgColor:      (s.wallet_bg_color    as string | undefined) ?? (themeJson?.primaryColor as string | undefined) ?? "#1a1a2e",
    logoUrl:      (s.wallet_logo_url    as string | undefined) ?? process.env.GOOGLE_WALLET_LOGO_URL ?? null,
    stripUrl:     (s.wallet_strip_url   as string | undefined) ?? null,
    programName:  (s.wallet_program_name as string | undefined) ?? shop.name,
    discountPct,
    rewardText,
  };
}

function progressBar(count: number, threshold: number): string {
  const bars = 10;
  const filled = Math.min(bars, Math.round((count % threshold) / threshold * bars));
  return "▓".repeat(filled) + "░".repeat(bars - filled) + `  ${count % threshold}/${threshold}`;
}

export async function upsertLoyaltyClass(shop: Shop) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const classId = `${ISSUER_ID}.${shop.id}`;
  const { bgColor: primaryColor, logoUrl: shopLogoUrl, stripUrl, programName } = shopWalletFields(shop);

  if (!shopLogoUrl) throw new Error("GOOGLE_WALLET_LOGO_URL non configuré (requis par Google Wallet)");
  const programLogo = {
    sourceUri: { uri: shopLogoUrl },
    contentDescription: { defaultValue: { language: "fr-FR", value: shop.name } },
  };

  const classBase: Record<string, unknown> = {
    issuerName: shop.name,
    programName,
    programLogo,
    rewardsTierLabel: "Visites",
    rewardsTier: "Fidélité",
    hexBackgroundColor: primaryColor,
  };

  if (stripUrl) {
    classBase.heroImage = {
      sourceUri: { uri: stripUrl },
      contentDescription: { defaultValue: { language: "fr-FR", value: programName } },
    };
  }

  try {
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`,
      method: "GET",
    });
    // Mise à jour des champs visuels uniquement.
    // Si la classe est déjà APPROVED, Google rejette tout PATCH → on ignore silencieusement
    // car la classe est déjà fonctionnelle et approuvée.
    const visualPatch: Record<string, unknown> = {
      hexBackgroundColor: classBase.hexBackgroundColor,
      programLogo: classBase.programLogo,
    };
    if (classBase.heroImage) visualPatch.heroImage = classBase.heroImage;
    try {
      await client.request({
        url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`,
        method: "PATCH",
        data: visualPatch,
      });
    } catch (patchErr: any) {
      const msg: string = patchErr?.message ?? patchErr?.response?.data?.error?.message ?? "";
      // "Invalid review status" = classe APPROVED → non modifiable sans re-révision, c'est OK
      if (!msg.includes("Invalid review status")) throw patchErr;
    }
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
  const { bgColor: primaryColor, logoUrl, stripUrl, discountPct, rewardText } = shopWalletFields(shop);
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
    header: isRewardReady ? "Remise disponible !" : "Progression",
    body: isRewardReady
      ? `Présentez ce pass en boutique pour votre remise -${discountPct}%`
      : progressBar(visitCount, threshold),
    id: "reward_info",
  });

  if (!isRewardReady) {
    textModulesData.push({
      header: `Votre récompense à ${threshold} visites`,
      body: rewardText,
      id: "reward_desc",
    });
  }

  const loyaltyObject: Record<string, unknown> = {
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

  if (logoUrl) {
    loyaltyObject.heroImage = {
      sourceUri: { uri: logoUrl },
      contentDescription: { defaultValue: { language: "fr-FR", value: shop.name } },
    };
  }
  if (stripUrl) {
    loyaltyObject.heroImage = {
      sourceUri: { uri: stripUrl },
      contentDescription: { defaultValue: { language: "fr-FR", value: shop.name } },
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
  threshold = 10,
  discountPct = 20,
  activeVoucherLabel?: string | null,
  bgColor?: string | null,
  rewardText?: string | null
) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const objectId = `${ISSUER_ID}.${customerId}`;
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
    header: isRewardReady ? "Remise disponible !" : "Progression",
    body: isRewardReady
      ? `Présentez ce pass en boutique pour votre remise -${discountPct}%`
      : progressBar(visitCount, threshold),
    id: "reward_info",
  });

  if (!isRewardReady && rewardText) {
    textModulesData.push({
      header: `Votre récompense à ${threshold} visites`,
      body: rewardText,
      id: "reward_desc",
    });
  }

  const patchData: Record<string, unknown> = {
    loyaltyPoints: {
      balance: {
        string: isRewardReady
          ? `REMISE -${discountPct}%`
          : `${visitCount} visite${visitCount > 1 ? "s" : ""}`,
      },
      label: isRewardReady ? "Remise disponible !" : "Fidélité",
    },
    textModulesData,
  };
  if (bgColor) patchData.hexBackgroundColor = bgColor;

  await client.request({
    url: `${GOOGLE_WALLET_BASE}/loyaltyObject/${objectId}`,
    method: "PATCH",
    data: patchData,
  });
}
