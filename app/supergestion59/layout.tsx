import { redirect } from "next/navigation";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { SuperSidebar } from "./SuperSidebar";

export default async function SuperLayout({ children }: { children: React.ReactNode }) {
  const { ctx } = await requireSuperRole();
  if (!ctx) redirect("/sg-login");

  return (
    <div className="flex min-h-screen bg-gray-950">
      <SuperSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
