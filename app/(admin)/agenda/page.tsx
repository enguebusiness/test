import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { AgendaView } from "./AgendaView";

export const dynamic = "force-dynamic";

export default async function AgendaPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const shop = db
    .prepare("SELECT name, shop_type, slug FROM shops WHERE id = ?")
    .get(shopId) as { name: string; shop_type: string; slug: string } | null;

  if (shop?.shop_type !== "grooming") redirect("/admin/dashboard");

  return (
    <div className="h-full flex flex-col -mx-6 -my-8 min-[900px]:mx-0 min-[900px]:my-0">
      <AgendaView shopName={shop?.name ?? ""} shopSlug={shop?.slug ?? ""} />
    </div>
  );
}
