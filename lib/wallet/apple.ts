import { PKPass } from "passkit-generator";
import type { Shop } from "@/types/database";
import { getAppUrl } from "@/lib/utils";

interface CustomerForPass {
  id: string;
  first_name: string | null;
  email: string;
}

function hexToRgbString(hex: string): string {
  const m = hex.replace("#", "").match(/^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return hex;
  return `rgb(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)})`;
}

/**
 * Génère un .pkpass Apple Wallet pour un client.
 *
 * Setup requis Apple Developer Portal :
 * 1. Créer un Pass Type ID (ex: pass.fr.hooklab.recurrence)
 * 2. Générer un certificat signataire (.p12) → exporter en PEM
 * 3. Télécharger le certificat WWDR
 * 4. Encoder chaque fichier en base64 et stocker dans .env :
 *      cat signer.crt.pem | base64 → APPLE_SIGNER_CERTIFICATE
 *      cat signer.key.pem | base64 → APPLE_SIGNER_KEY
 *      cat AppleWWDRCAG3.cer | base64 → APPLE_WWDR_CERTIFICATE
 */
export async function generateApplePass(
  customer: CustomerForPass,
  shop: Shop,
  visitCount: number,
  _hasActiveVoucher: boolean,
  pointsBalance = 0
): Promise<Uint8Array> {
  const s = shop as any;
  const wwdr = Buffer.from(process.env.APPLE_WWDR_CERTIFICATE!, "base64");
  const signerCert = Buffer.from(process.env.APPLE_SIGNER_CERTIFICATE!, "base64");
  const signerKey = Buffer.from(process.env.APPLE_SIGNER_KEY!, "base64");

  const loyaltyMode: "points" | "visits" = s.loyalty_mode === "points" ? "points" : "visits";
  const themeJson = shop.theme as Record<string, unknown> | null;
  const discountPct = (themeJson?.rewardDiscountPct as number | undefined) ?? (s.visit_reward_discount_pct as number | undefined) ?? 20;
  const programName = (s.wallet_program_name as string | undefined) ?? shop.name;
  const threshold = shop.visit_reward_threshold ?? 10;
  const remaining = threshold - (visitCount % threshold);
  const isRewardReady = loyaltyMode === "visits" && visitCount > 0 && visitCount % threshold === 0;
  const rewardType = (s.reward_type as string | undefined) ?? "voucher_pct";
  const rewardLabelCustom = s.reward_label as string | null | undefined;
  const rewardText = rewardType === "gift"
    ? (rewardLabelCustom ?? "Cadeau offert")
    : rewardType === "voucher_fixed"
    ? (rewardLabelCustom ?? "Bon de réduction")
    : `-${discountPct}% sur votre prochaine visite`;

  // Téléchargement optionnel du logo et de la bannière définis dans les réglages
  const appUrl = getAppUrl();
  const toAbsolute = (url: string) => url.startsWith("http") ? url : `${appUrl}${url.startsWith("/") ? "" : "/"}${url}`;

  let logoBuffer: Buffer | null = null;
  if (s.wallet_logo_url) {
    try {
      const r = await fetch(toAbsolute(s.wallet_logo_url as string));
      if (r.ok) logoBuffer = Buffer.from(await r.arrayBuffer());
    } catch { /* logo facultatif */ }
  }

  let stripBuffer: Buffer | null = null;
  if (s.wallet_strip_url) {
    try {
      const r = await fetch(toAbsolute(s.wallet_strip_url as string));
      if (r.ok) stripBuffer = Buffer.from(await r.arrayBuffer());
    } catch { /* strip facultatif */ }
  }

  const emptyIcon = Buffer.alloc(68);
  const pass = new PKPass(
    {
      "icon.png":    logoBuffer ?? emptyIcon,
      "icon@2x.png": logoBuffer ?? emptyIcon,
      "logo.png":    logoBuffer ?? emptyIcon,
      "logo@2x.png": logoBuffer ?? emptyIcon,
      ...(stripBuffer ? { "strip.png": stripBuffer, "strip@2x.png": stripBuffer } : {}),
    },
    {
      wwdr,
      signerCert,
      signerKey,
      signerKeyPassphrase: process.env.APPLE_SIGNER_KEY_PASSPHRASE,
    },
    // Props sérialisables dans pass.json
    {
      serialNumber: customer.id,
      description: `Carte de fidélité ${shop.name}`,
      organizationName: shop.name,
      passTypeIdentifier: process.env.APPLE_PASS_TYPE_IDENTIFIER!,
      teamIdentifier: process.env.APPLE_TEAM_IDENTIFIER!,
      logoText: s.wallet_logo_text ?? programName,
      webServiceURL: `${appUrl}/api/wallet/apple/push`,
      authenticationToken: customer.id,
      backgroundColor: (s.wallet_primary_color ?? s.wallet_bg_color) ? hexToRgbString(s.wallet_primary_color ?? s.wallet_bg_color) : "rgb(26, 26, 46)",
      foregroundColor: s.wallet_fg_color ? hexToRgbString(s.wallet_fg_color) : "rgb(255, 255, 255)",
      labelColor: s.wallet_label_color ? hexToRgbString(s.wallet_label_color) : "rgb(232, 197, 71)",
    }
  );

  // ─── Type de pass ─────────────────────────────────────────────────────────
  pass.type = "storeCard";

  // ─── Géolocalisation (affichage sur écran verrouillé à proximité) ─────────
  if (shop.lat && shop.lng) {
    pass.setLocations(
      {
        latitude: shop.lat,
        longitude: shop.lng,
        relevantText: `Vous êtes près de ${shop.name} !`,
      }
    );
  }

  // ─── Champs principaux ────────────────────────────────────────────────────
  if (loyaltyMode === "points") {
    pass.primaryFields.push({
      key: "points",
      label: "POINTS",
      value: String(pointsBalance),
      textAlignment: "PKTextAlignmentCenter",
    });
    pass.secondaryFields.push({
      key: "name",
      label: "CLIENT",
      value: customer.first_name ?? customer.email,
    });
    pass.auxiliaryFields.push({
      key: "program",
      label: "PROGRAMME",
      value: "1€ dépensé = 1 point",
    });
  } else {
    pass.primaryFields.push({
      key: "points",
      label: isRewardReady ? "REMISE DISPONIBLE" : "VISITES",
      value: isRewardReady ? `-${discountPct}%` : String(visitCount),
      textAlignment: "PKTextAlignmentCenter",
    });
    pass.secondaryFields.push(
      {
        key: "name",
        label: "CLIENT",
        value: customer.first_name ?? customer.email,
      },
      {
        key: "next",
        label: isRewardReady ? "STATUT" : "ENCORE",
        value: isRewardReady ? "À utiliser en boutique" : `${remaining} visite${remaining > 1 ? "s" : ""}`,
      }
    );
    pass.auxiliaryFields.push({
      key: "program",
      label: "RÉCOMPENSE À " + threshold + " VISITES",
      value: rewardText,
    });
  }

  // ─── Verso du pass ────────────────────────────────────────────────────────
  pass.backFields.push(
    {
      key: "info",
      label: "Comment ça marche ?",
      value: `Cumulez ${threshold} visites pour obtenir une remise de -${discountPct}% sur votre prochain achat.`,
    },
    {
      key: "contact",
      label: "Contact",
      value: shop.admin_email,
    },
    {
      key: "privacy",
      label: "Données personnelles",
      value:
        "Vos données sont utilisées uniquement dans le cadre de ce programme de fidélité.",
    },
    {
      key: "powered_by",
      label: "Propulsé par",
      value: "Récurrence — hooklab.fr",
    }
  );

  // ─── QR Code (identifiant client pour scan) ───────────────────────────────
  pass.setBarcodes({
    message: customer.id,
    format: "PKBarcodeFormatQR",
    messageEncoding: "iso-8859-1",
  });

  const buffer = pass.getAsBuffer();
  return new Uint8Array(buffer);
}
