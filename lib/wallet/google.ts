import { GoogleAuth, JWT } from "google-auth-library";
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
 */
export async function upsertLoyaltyClass(shop: Shop) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const classId = `${ISSUER_ID}.${shop.id}`;

  const loyaltyClass = {
    id: classId,
    issuerName: shop.name,
    programName: shop.name,
    programLogo: {
      sourceUri: {
        uri: `${process.env.NEXT_PUBLIC_APP_URL}/icons/icon-192x192.png`,
      },
      contentDescription: { defaultValue: { language: "fr-FR", value: shop.name } },
    },
    rewardsTierLabel: "Visites",
    rewardsTier: "Fidélité",
    reviewStatus: "UNDER_REVIEW",
  };

  try {
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`,
      method: "GET",
    });
    await client.request({
      url: `${GOOGLE_WALLET_BASE}/loyaltyClass/${classId}`,
      method: "PUT",
      data: loyaltyClass,
    });
  } catch (err: any) {
    if (err?.response?.status === 404) {
      await client.request({
        url: `${GOOGLE_WALLET_BASE}/loyaltyClass`,
        method: "POST",
        data: loyaltyClass,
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
  visitCount: number
): Promise<string> {
  const serviceAccount = getServiceAccount();
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const classId = `${ISSUER_ID}.${shop.id}`;
  const objectId = `${ISSUER_ID}.${customer.id}`;
  const threshold = shop.visit_reward_threshold ?? 10;
  const isRewardReady = visitCount > 0 && visitCount % threshold === 0;

  const loyaltyObject = {
    id: objectId,
    classId,
    state: "ACTIVE",
    accountId: customer.id,
    accountName: customer.first_name ?? customer.email,
    loyaltyPoints: {
      balance: {
        string: isRewardReady
          ? "REMISE -20%"
          : `${visitCount} visite${visitCount > 1 ? "s" : ""}`,
      },
      label: isRewardReady ? "Remise disponible !" : "Fidélité",
    },
    textModulesData: [
      {
        header: "Prochaine récompense",
        body: isRewardReady
          ? "Présentez ce pass en boutique pour votre remise -20%"
          : `Plus que ${threshold - (visitCount % threshold)} visite${threshold - (visitCount % threshold) > 1 ? "s" : ""} avant votre remise`,
        id: "reward_info",
      },
    ],
    barcode: {
      type: "QR_CODE",
      value: customer.id,
      alternateText: customer.id.substring(0, 8).toUpperCase(),
    },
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

  // Génération du JWT "Save to Google Wallet" via google-auth-library JWT
  const jwtClient = new JWT({
    email: serviceAccount.client_email,
    key: serviceAccount.private_key,
    scopes: ["https://www.googleapis.com/auth/wallet_object.issuer"],
  });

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
 * Met à jour uniquement le solde de points d'un LoyaltyObject existant.
 */
export async function updateGoogleWalletPoints(
  customerId: string,
  _shopId: string,
  visitCount: number,
  threshold = 10
) {
  const auth = getGoogleAuth();
  const client = await auth.getClient() as any;
  const objectId = `${ISSUER_ID}.${customerId}`;
  const isRewardReady = visitCount > 0 && visitCount % threshold === 0;

  await client.request({
    url: `${GOOGLE_WALLET_BASE}/loyaltyObject/${objectId}`,
    method: "PATCH",
    data: {
      loyaltyPoints: {
        balance: {
          string: isRewardReady
            ? "REMISE -20%"
            : `${visitCount} visite${visitCount > 1 ? "s" : ""}`,
        },
        label: isRewardReady ? "Remise disponible !" : "Fidélité",
      },
    },
  });
}
