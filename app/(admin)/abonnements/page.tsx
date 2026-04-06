import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { AbonnementsView } from "./AbonnementsView";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Abonnements" };
export const dynamic = "force-dynamic";

export default async function AbonnementsPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  return <PageWrapper className="space-y-6"><AbonnementsView /></PageWrapper>;
}
