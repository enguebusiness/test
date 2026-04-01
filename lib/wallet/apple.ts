import { PKPass } from "passkit-generator";
import type { Shop } from "@/types/database";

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
  _hasActiveVoucher: boolean
): Promise<Uint8Array> {
  const s = shop as any;
  const wwdr = Buffer.from(process.env.APPLE_WWDR_CERTIFICATE!, "base64");
  const signerCert = Buffer.from(process.env.APPLE_SIGNER_CERTIFICATE!, "base64");
  const signerKey = Buffer.from(process.env.APPLE_SIGNER_KEY!, "base64");

  const themeJson = shop.theme as Record<string, unknown> | null;
  const discountPct = (themeJson?.rewardDiscountPct as number | undefined) ?? (s.visit_reward_discount_pct as number | undefined) ?? 20;
  const programName = (s.wallet_program_name as string | undefined) ?? shop.name;
  const threshold = shop.visit_reward_threshold ?? 10;
  const remaining = threshold - (visitCount % threshold);
  const isRewardReady = visitCount > 0 && visitCount % threshold === 0;
  const rewardType = (s.reward_type as string | undefined) ?? "voucher_pct";
  const rewardLabelCustom = s.reward_label as string | null | undefined;
  const rewardText = rewardType === "gift"
    ? (rewardLabelCustom ?? "Cadeau offert")
    : rewardType === "voucher_fixed"
    ? (rewardLabelCustom ?? "Bon de réduction")
    : `-${discountPct}% sur votre prochaine visite`;

  const pass = new PKPass(
    {
      // Icônes minimales requises (remplacer par de vrais assets en production)
      "icon.png": Buffer.alloc(68), // PNG 1x1 vide
      "icon@2x.png": Buffer.alloc(68),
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
      webServiceURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/wallet/apple/push`,
      authenticationToken: customer.id,
      backgroundColor: s.wallet_bg_color ? hexToRgbString(s.wallet_bg_color) : "rgb(26, 26, 46)",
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
      label: isRewardReady ? "STATUT" : `ENCORE`,
      value: isRewardReady
        ? "À utiliser en boutique"
        : `${remaining} visite${remaining > 1 ? "s" : ""}`,
    }
  );

  pass.auxiliaryFields.push({
    key: "program",
    label: "RÉCOMPENSE À " + threshold + " VISITES",
    value: rewardText,
  });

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
