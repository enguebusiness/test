import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { verifyOptinToken } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { randomBytes, createHash } from "crypto";

type Action = "email" | "data" | "both" | "full_delete";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const rl = checkRateLimit(`unsubscribe:${ip}`, 10, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
    }

    const { token, action } = (await request.json()) as { token: string; action: Action };

    if (!token || !["email", "data", "both", "full_delete"].includes(action)) {
      return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
    }

    const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? ""); // Infinity — lien valable à vie
    if (!payload) {
      return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });
    }

    const { shopId, email } = payload;
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    // Chercher le client par email (chiffré — scan + décryptage)
    const rows = db.prepare(
      "SELECT id, first_name, last_name, email FROM customers WHERE shop_id = ?"
    ).all(shopId) as any[];

    const customer = rows.map(r => decryptRow(r, key, ["email", "first_name", "last_name"] as any))
      .find(c => c.email === email) ?? null;

    // Désinscrire des emails
    if (action === "email" || action === "both" || action === "full_delete") {
      if (customer) {
        db.prepare(
          "UPDATE customers SET unsubscribed_at = ? WHERE id = ? AND unsubscribed_at IS NULL"
        ).run(new Date().toISOString(), customer.id);
      }
    }

    // Créer une demande de suppression RGPD
    if (action === "data" || action === "both" || action === "full_delete") {
      const customerName = customer
        ? [customer.first_name, customer.last_name].filter(Boolean).join(" ") || null
        : null;
      const deletionType = action === "full_delete" ? "full_delete" : "pseudonymise";
      const reason = action === "full_delete"
        ? "Demande de suppression complète via lien RGPD"
        : "Demande de pseudonymisation via lien RGPD (email)";

      db.prepare(`
        INSERT INTO deletion_requests (id, shop_id, customer_id, customer_email, customer_name, reason, status, deletion_type)
        VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
      `).run(
        opaqueId(),
        shopId,
        customer?.id ?? null,
        email,
        customerName,
        reason,
        deletionType,
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[POST /api/customers/unsubscribe]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
