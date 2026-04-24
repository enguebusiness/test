import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { SessionRecapClient } from "./SessionRecapClient";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Récap de séance" };

interface PageProps {
  params: Promise<{ appointmentId: string }>;
}

export default async function SessionRecapPage({ params }: PageProps) {
  const { appointmentId } = await params;

  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Fetch appointment with customer and pet via JOIN
  const apptRaw = db.prepare(`
    SELECT
      a.id, a.starts_at, a.ends_at, a.service, a.status, a.notes,
      a.session_photo_url, a.recommended_product_ids, a.session_notes, a.price_cents,
      c.id        AS customer_id,
      c.first_name AS customer_first_name,
      c.last_name  AS customer_last_name,
      c.email      AS customer_email,
      c.phone      AS customer_phone,
      p.id         AS pet_id,
      p.name       AS pet_name,
      p.breed      AS pet_breed,
      p.coat_type  AS pet_coat_type,
      p.notes      AS pet_notes
    FROM appointments a
    LEFT JOIN customers c ON a.customer_id = c.id
    LEFT JOIN pets p ON a.pet_id = p.id
    WHERE a.id = ? AND a.shop_id = ?
  `).get(appointmentId, shopId) as any;

  if (!apptRaw) notFound();

  // Decrypt customer PII
  const customerDecrypted = decryptRow(
    {
      id:         apptRaw.customer_id,
      first_name: apptRaw.customer_first_name,
      last_name:  apptRaw.customer_last_name,
      email:      apptRaw.customer_email,
      phone:      apptRaw.customer_phone,
    },
    key,
    ["first_name", "last_name", "email", "phone"]
  );

  // Decrypt pet name
  const petDecrypted = apptRaw.pet_id
    ? decryptRow(
        {
          id:        apptRaw.pet_id,
          name:      apptRaw.pet_name,
          breed:     apptRaw.pet_breed,
          coat_type: apptRaw.pet_coat_type,
          notes:     apptRaw.pet_notes,
        },
        key,
        ["name"]
      )
    : null;

  const appointment = {
    id:                      apptRaw.id,
    starts_at:               apptRaw.starts_at,
    ends_at:                 apptRaw.ends_at,
    service:                 apptRaw.service,
    status:                  apptRaw.status,
    notes:                   apptRaw.notes,
    session_photo_url:       apptRaw.session_photo_url,
    recommended_product_ids: apptRaw.recommended_product_ids
      ? JSON.parse(apptRaw.recommended_product_ids)
      : [],
    session_notes:           apptRaw.session_notes,
    price_cents:             apptRaw.price_cents,
    customer:                customerDecrypted,
    pet:                     petDecrypted,
  };

  // Fetch products
  const products = db.prepare(`
    SELECT id, name, price_cents, coat_types, trigger_needs, description
    FROM products
    WHERE shop_id = ? AND active = 1
    ORDER BY name
  `).all(shopId) as any[];

  // Fetch last appointment for the same pet (for context)
  let lastAppt: { starts_at: string; session_notes: string | null; recommended_product_ids: string[] } | null = null;
  if (petDecrypted?.id) {
    const pastRaw = db.prepare(`
      SELECT starts_at, session_notes, recommended_product_ids
      FROM appointments
      WHERE shop_id = ? AND pet_id = ? AND id != ? AND session_notes IS NOT NULL
      ORDER BY starts_at DESC
      LIMIT 1
    `).get(shopId, petDecrypted.id, appointmentId) as any;

    if (pastRaw) {
      lastAppt = {
        ...pastRaw,
        recommended_product_ids: pastRaw.recommended_product_ids
          ? JSON.parse(pastRaw.recommended_product_ids)
          : [],
      };
    }
  }

  return (
    <SessionRecapClient
      appointment={appointment}
      products={products}
      lastAppt={lastAppt}
    />
  );
}
