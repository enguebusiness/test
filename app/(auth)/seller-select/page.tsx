import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/session";
import { getDb } from "@/lib/db/client";
import { SellerPickerClient } from "./SellerPickerClient";
import theme from "@/theme.config";

export const metadata = { title: `Qui êtes-vous ? — ${theme.shopName}` };

export default async function SellerSelectPage() {
  const session = await getAdminSession();
  if (!session) redirect("/login");

  const { shopId } = session;

  let sellers: { id: string; name: string; location: string | null }[] = [];
  try {
    const db = getDb(shopId);
    sellers = db.prepare(
      "SELECT id, name, location FROM sellers WHERE shop_id = ? AND active = 1 ORDER BY name"
    ).all(shopId) as typeof sellers;
  } catch {
    redirect("/login?error=no-shop");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-xs">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-1">
            {theme.shopName}
          </p>
          <h1 className="text-xl font-semibold" style={{ color: "var(--color-primary)" }}>
            Qui êtes-vous ?
          </h1>
        </div>

        <SellerPickerClient sellers={sellers} />
      </div>
    </div>
  );
}
