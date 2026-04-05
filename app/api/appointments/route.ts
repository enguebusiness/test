import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";
import { sendAppointmentConfirmEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul", coupe_seule: "Coupe seule",
  griffes: "Coupe griffes", autre: "Prestation",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
function fmtDuration(startsAt: string, endsAt: string) {
  const min = Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`) : `${m} min`;
}

function parseJsonField(val: unknown) {
  if (val == null) return null;
  if (typeof val === "string") return JSON.parse(val);
  return val;
}

function enrichAppointment(
  row: any,
  customerRow: any | null,
  petRow: any | null,
  key: ReturnType<typeof shopKey>
) {
  const customer = customerRow
    ? decryptRow(customerRow, key, ["first_name", "last_name", "email", "phone"])
    : null;
  const pet = petRow
    ? decryptRow(petRow, key, ["name"])
    : null;
  return {
    ...row,
    recommended_product_ids: parseJsonField(row.recommended_product_ids),
    customer,
    pet,
  };
}

/** GET /api/appointments?from=ISO&to=ISO */
export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const from  = request.nextUrl.searchParams.get("from");
  const to    = request.nextUrl.searchParams.get("to");
  const petId = request.nextUrl.searchParams.get("petId");
  const limit = request.nextUrl.searchParams.get("limit");

  let sql  = "SELECT * FROM appointments WHERE shop_id = ?";
  const args: unknown[] = [shopId];

  if (from)  { sql += " AND starts_at >= ?"; args.push(from); }
  if (to)    { sql += " AND starts_at <= ?"; args.push(to); }
  if (petId) { sql += " AND pet_id = ?";     args.push(petId); }
  sql += " ORDER BY starts_at";
  if (limit) { sql += " LIMIT ?"; args.push(parseInt(limit, 10)); }

  const rows = db.prepare(sql).all(...args) as any[];

  // Collect unique customer and pet IDs for batch lookup
  const customerIds = [...new Set(rows.map((r) => r.customer_id).filter(Boolean))] as string[];
  const petIds      = [...new Set(rows.map((r) => r.pet_id).filter(Boolean))]      as string[];

  const customerMap: Record<string, any> = {};
  if (customerIds.length > 0) {
    const ph = customerIds.map(() => "?").join(",");
    const custRows = db
      .prepare(`SELECT id, first_name, last_name, email, phone, visit_count, points_balance FROM customers WHERE id IN (${ph}) AND shop_id = ?`)
      .all(...customerIds, shopId) as any[];
    for (const c of custRows) customerMap[c.id] = c;
  }

  const petMap: Record<string, any> = {};
  if (petIds.length > 0) {
    const ph = petIds.map(() => "?").join(",");
    const petRows = db
      .prepare(`SELECT id, name, breed, coat_type, notes, photo_url FROM pets WHERE id IN (${ph}) AND shop_id = ?`)
      .all(...petIds, shopId) as any[];
    for (const p of petRows) petMap[p.id] = p;
  }

  const data = rows.map((r) =>
    enrichAppointment(r, r.customer_id ? customerMap[r.customer_id] ?? null : null, r.pet_id ? petMap[r.pet_id] ?? null : null, key)
  );

  return NextResponse.json(data);
}

/** POST /api/appointments */
export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const body = await request.json();
  const { customerId, petId, service, startsAt, endsAt, notes, status = "scheduled", addedBy } = body;

  if (!startsAt || !endsAt) {
    return NextResponse.json({ error: "startsAt et endsAt requis" }, { status: 400 });
  }
  if (new Date(endsAt) <= new Date(startsAt)) {
    return NextResponse.json({ error: "endsAt doit être après startsAt" }, { status: 400 });
  }

  // Anti-double booking: check for overlapping appointments (not cancelled/no_show)
  const conflict = db
    .prepare(
      "SELECT id FROM appointments WHERE shop_id = ? AND status NOT IN ('cancelled','no_show') AND starts_at < ? AND ends_at > ? LIMIT 1"
    )
    .get(shopId, endsAt, startsAt) as any;

  if (conflict) {
    return NextResponse.json({ error: "Ce créneau est déjà occupé." }, { status: 409 });
  }

  const id  = opaqueId();
  const now = new Date().toISOString();
  const modToken = opaqueId();

  db.prepare(
    `INSERT INTO appointments
       (id, shop_id, customer_id, pet_id, seller_id, service, starts_at, ends_at, notes, added_by, status, modification_token, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id, shopId,
    customerId || null,
    petId || null,
    userId,
    service || null,
    startsAt, endsAt,
    notes?.trim() || null,
    addedBy || null,
    status,
    modToken,
    now, now
  );

  const row = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id) as any;

  // Fetch customer and pet for the response
  const customerRow = row.customer_id
    ? db.prepare("SELECT id, first_name, last_name, email, phone, visit_count, points_balance FROM customers WHERE id = ? AND shop_id = ? LIMIT 1").get(row.customer_id, shopId) as any
    : null;
  const petRow = row.pet_id
    ? db.prepare("SELECT id, name, breed, coat_type, notes FROM pets WHERE id = ? AND shop_id = ? LIMIT 1").get(row.pet_id, shopId) as any
    : null;

  const data = enrichAppointment(row, customerRow, petRow, key);

  // Send confirmation email (non-blocking)
  const customerEmail = data.customer?.email;
  console.log("[appointments POST] confirm email check — customerId:", data.customer_id, "email:", customerEmail ?? "(none)");
  if (customerEmail) {
    const shopRow = db.prepare("SELECT name, address, slug, shop_type, email_header_bg_color, email_header_logo_url, email_header_banner_url FROM shops WHERE id = ? LIMIT 1").get(shopId) as any;
    console.log("[appointments POST] shop for email:", JSON.stringify(shopRow));
    const isGrooming = shopRow?.shop_type === "grooming";
    let unsubscribeUrl: string | null = null;
    if (isGrooming) {
      const token = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "");
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
      unsubscribeUrl = `${appUrl}/unsubscribe?token=${token}`;
    }
    sendAppointmentConfirmEmail({
      to:                customerEmail,
      firstName:         data.customer?.first_name ?? "",
      shopName:          shopRow?.name ?? "",
      petName:           data.pet ? decryptRow(petRow, key, ["name"]).name : null,
      service:           service ?? null,
      dateLabel:         `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
      durationLabel:     fmtDuration(startsAt, endsAt),
      shopAddress:       shopRow?.address ?? null,
      modificationToken: String(data.modification_token ?? ""),
      shopSlug:          shopRow?.slug ?? "",
      unsubscribeUrl,
      headerBgColor:     shopRow?.email_header_bg_color   ?? null,
      headerLogoUrl:     shopRow?.email_header_logo_url   ?? null,
      headerBannerUrl:   shopRow?.email_header_banner_url ?? null,
    })
      .then(r => {
        if ((r as any)?.error) console.error("[appointments POST] confirm email resend error:", JSON.stringify((r as any).error));
        else console.log("[appointments POST] confirm email sent — id:", (r as any)?.data?.id ?? (r as any)?.id);
      })
      .catch(e => console.error("[appointments POST] confirm email error:", e));
  }

  return NextResponse.json(data, { status: 201 });
}
