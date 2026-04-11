import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { WelcomePageSettings } from "../WelcomePageSettings";

export const metadata: Metadata = { title: "Page fidélité client" };
export const dynamic = "force-dynamic";

const T = { text: "#1C1C1E", textTer: "#8E8E93" };

export default async function WelcomeSettingsPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);

  const shopRow = db.prepare(
    "SELECT theme, email_header_bg_color, wallet_bg_color, email_header_logo_url, wallet_logo_url FROM shops WHERE id = ?"
  ).get(shopId) as {
    theme: string | null;
    email_header_bg_color: string | null;
    wallet_bg_color: string | null;
    email_header_logo_url: string | null;
    wallet_logo_url: string | null;
  } | null;

  let shopTheme: Record<string, unknown> = {};
  try { if (shopRow?.theme) shopTheme = JSON.parse(shopRow.theme); } catch { /* ignore */ }

  return (
    <PageWrapper className="max-w-3xl space-y-8">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/settings"
          className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]"
          style={{ color: "#8E8E93" }}
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: T.text, letterSpacing: "-0.02em" }}>Page fidélité client</h1>
          <p className="text-xs mt-0.5" style={{ color: T.textTer }}>Fond et bannière de la page de suivi des points</p>
        </div>
      </div>

      <WelcomePageSettings
        initial={{
          bgColor:     (shopTheme.welcome_page_bg_color     as string | null) ?? null,
          bannerUrl:   (shopTheme.welcome_page_banner_url   as string | null) ?? null,
          accentColor: (shopTheme.welcome_page_accent_color as string | null) ?? shopRow?.email_header_bg_color ?? shopRow?.wallet_bg_color ?? null,
          logoUrl:     (shopTheme.welcome_page_logo_url     as string | null) ?? shopRow?.email_header_logo_url ?? shopRow?.wallet_logo_url ?? null,
        }}
      />
    </PageWrapper>
  );
}
