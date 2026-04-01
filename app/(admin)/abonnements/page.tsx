import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { AbonnementsView } from "./AbonnementsView";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Abonnements" };
export const dynamic = "force-dynamic";

export default async function AbonnementsPage() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "admin") redirect("/admin/dashboard");
  return <PageWrapper className="space-y-6"><AbonnementsView /></PageWrapper>;
}
