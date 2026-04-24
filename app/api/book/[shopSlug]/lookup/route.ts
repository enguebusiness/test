import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return "***";
  return digits.slice(0, 2) + " ** ** ** " + digits.slice(-2);
}

/**
 * GET /api/book/[shopSlug]/lookup?email=... ou ?phone=...
 * Recherche publique d'un client existant pour préremplir le formulaire.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const { searchParams } = new URL(request.url);
  const emailRaw = searchParams.get("email")?.trim().toLowerCase() ?? "";
  const phoneRaw = searchParams.get("phone")?.trim() ?? "";

  if (!emailRaw && !phoneRaw) {
    return NextResponse.json({ found: false });
  }

  const shop = getShopBySlug(shopSlug);
  if (!shop || !shop.active) return NextResponse.json({ found: false });

  const db  = getDb(shop.id);
  const key = shopKey(shop.id);

  // All customers are PII-encrypted — we must scan and decrypt to match
  // For performance, we fetch all and compare in JS (acceptable for small shops)
  let customer: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    phone: string | null;
  } | null = null;

  const allCustomers = db.prepare(
    "SELECT id, first_name, last_name, email, phone FROM customers WHERE shop_id = ?"
  ).all(shop.id) as any[];

  if (emailRaw) {
    for (const row of allCustomers) {
      const dec = decrypt(row.email, key);
      if (dec && dec.toLowerCase() === emailRaw) {
        customer = {
          id:         row.id,
          first_name: decrypt(row.first_name, key),
          last_name:  decrypt(row.last_name, key),
          email:      dec,
          phone:      decrypt(row.phone, key),
        };
        break;
      }
    }
  } else {
    const digits = phoneRaw.replace(/\D/g, "");
    if (digits.length < 6) return NextResponse.json({ found: false });
    const suffix = digits.slice(-9);
    for (const row of allCustomers) {
      const decPhone = decrypt(row.phone, key);
      if (decPhone && decPhone.replace(/\D/g, "").endsWith(suffix)) {
        customer = {
          id:         row.id,
          first_name: decrypt(row.first_name, key),
          last_name:  decrypt(row.last_name, key),
          email:      decrypt(row.email, key) ?? "",
          phone:      decPhone,
        };
        break;
      }
    }
  }

  if (!customer) return NextResponse.json({ found: false });

  // Dernier animal connu pour ce client
  const lastAppt = db.prepare(`
    SELECT p.name FROM appointments a
    LEFT JOIN pets p ON p.id = a.pet_id
    WHERE a.customer_id = ? AND a.shop_id = ? AND a.pet_id IS NOT NULL
    ORDER BY a.starts_at DESC LIMIT 1
  `).get(customer.id, shop.id) as { name: string } | undefined;

  return NextResponse.json({
    found: true,
    firstName:    customer.first_name,
    lastName:     customer.last_name,
    email:        customer.email,
    phone:        customer.phone,
    petName:      lastAppt?.name ?? null,
    maskedEmail:  maskEmail(customer.email),
    maskedPhone:  customer.phone ? maskPhone(customer.phone) : null,
  });
}
