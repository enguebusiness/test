import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import type { Metadata } from "next";
import { MessagesClient } from "./MessagesClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);

  const shopRow = db.prepare("SELECT shop_type FROM shops WHERE id = ?").get(shopId) as any;
  if (shopRow?.shop_type !== "grooming") redirect("/admin/automations");

  const { tab } = await searchParams;
  const activeTab = tab === "manual" ? "manual" : "auto";

  return <MessagesClient shopId={shopId} activeTab={activeTab} />;
}
