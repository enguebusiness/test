import { notFound } from "next/navigation";
import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { SessionRecapClient } from "./SessionRecapClient";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Récap de séance" };

interface PageProps {
  params: Promise<{ appointmentId: string }>;
}

export default async function SessionRecapPage({ params }: PageProps) {
  const { appointmentId } = await params;
  const shopId = await getShopId();
  if (!shopId) notFound();

  const admin = getSupabaseAdminClient();

  const [apptRes, productsRes] = await Promise.all([
    (admin as any)
      .from("appointments")
      .select(`
        id, starts_at, ends_at, service, status, notes, session_photo_url,
        recommended_product_ids, session_notes, price_cents,
        customer:customers(id, first_name, last_name, email, phone),
        pet:pets(id, name, breed, coat_type, notes)
      `)
      .eq("id", appointmentId)
      .eq("shop_id", shopId)
      .single(),
    admin
      .from("products" as any)
      .select("id, name, price_cents, coat_types, trigger_needs, description")
      .eq("shop_id", shopId)
      .eq("active", true)
      .order("name"),
  ]);

  if (apptRes.error || !apptRes.data) notFound();

  const appointment = apptRes.data as any;
  const products = (productsRes.data ?? []) as any[];

  // Fetch last appointment for the same pet (for context)
  let lastAppt: { starts_at: string; session_notes: string | null; recommended_product_ids: string[] } | null = null;
  if (appointment.pet?.id) {
    const { data: past } = await (admin as any)
      .from("appointments")
      .select("starts_at, session_notes, recommended_product_ids")
      .eq("shop_id", shopId)
      .eq("pet_id", appointment.pet.id)
      .not("id", "eq", appointmentId)
      .not("session_notes", "is", null)
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    lastAppt = past ?? null;
  }

  return (
    <SessionRecapClient
      appointment={appointment}
      products={products}
      lastAppt={lastAppt}
    />
  );
}
