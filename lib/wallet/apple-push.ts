/**
 * Envoi de notifications APNs pour les mises à jour de pass Apple Wallet.
 *
 * Variables d'environnement requises :
 *   APNS_KEY_ID               — Key ID du certificat .p8 (Developer Portal)
 *   APNS_TEAM_ID              — Team ID Apple Developer
 *   APNS_PRIVATE_KEY_BASE64   — Contenu du fichier .p8 encodé en base64
 *   APPLE_PASS_TYPE_IDENTIFIER — ex: pass.fr.hooklab.recurrence
 *
 * Le payload est volontairement vide {} — iOS appelle ensuite notre endpoint
 * /v1/passes/{passTypeIdentifier}/{serialNumber} pour récupérer le pass mis à jour.
 */

import * as http2 from "http2";
import { createSign } from "crypto";

// Cache JWT valide 50 minutes (expire à 60 min côté Apple)
let _jwtCache: { token: string; iat: number } | null = null;

function getJWT(): string {
  const now = Math.floor(Date.now() / 1000);
  if (_jwtCache && now - _jwtCache.iat < 3000) return _jwtCache.token;

  const keyId   = process.env.APNS_KEY_ID!;
  const teamId  = process.env.APNS_TEAM_ID!;
  const pemKey  = Buffer.from(process.env.APNS_PRIVATE_KEY_BASE64!, "base64").toString("utf8");

  const header  = Buffer.from(JSON.stringify({ alg: "ES256", kid: keyId })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iss: teamId, iat: now })).toString("base64url");
  const unsigned = `${header}.${payload}`;

  const sign = createSign("SHA256");
  sign.update(unsigned);
  // ieee-p1363 = format JWS (r||s concaténé, pas DER)
  const sig = sign.sign({ key: pemKey, dsaEncoding: "ieee-p1363" }).toString("base64url");

  const token = `${unsigned}.${sig}`;
  _jwtCache = { token, iat: now };
  return token;
}

/**
 * Envoie un ping APNs à un device token Apple Wallet.
 * Retourne true si 200, false sinon (token invalide, erreur réseau, config manquante).
 */
export async function sendAppleWalletPush(deviceToken: string): Promise<boolean> {
  const passTypeId = process.env.APPLE_PASS_TYPE_IDENTIFIER;
  if (
    !passTypeId ||
    !process.env.APNS_KEY_ID ||
    !process.env.APNS_TEAM_ID ||
    !process.env.APNS_PRIVATE_KEY_BASE64
  ) {
    console.warn("[apple-push] Variables APNS non configurées — push ignoré");
    return false;
  }

  return new Promise((resolve) => {
    const client = http2.connect("https://api.push.apple.com");

    client.on("error", (err) => {
      console.error("[apple-push] http2 connect error:", err.message);
      resolve(false);
    });

    const body = "{}";
    const req = client.request({
      ":method":        "POST",
      ":path":          `/3/device/${deviceToken}`,
      "authorization":  `bearer ${getJWT()}`,
      "apns-topic":     passTypeId,
      "apns-push-type": "background",
      "apns-priority":  "5",
      "content-type":   "application/json",
      "content-length": String(Buffer.byteLength(body)),
    });

    req.write(body);
    req.end();

    let status = 0;
    req.on("response", (headers) => {
      status = (headers[":status"] as number) ?? 0;
    });

    req.on("end", () => {
      client.close();
      if (status !== 200) {
        console.warn(`[apple-push] APNs status ${status} for token ${deviceToken.slice(0, 8)}…`);
      }
      resolve(status === 200);
    });

    req.on("error", (err) => {
      console.error("[apple-push] request error:", err.message);
      client.close();
      resolve(false);
    });

    // Timeout 10s
    setTimeout(() => { client.close(); resolve(false); }, 10_000);
  });
}
