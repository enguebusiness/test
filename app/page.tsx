import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";

export default async function RootPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (token) {
    const session = await verifySession(token);
    if (session) redirect("/admin/dashboard");
  }
  redirect("/login");
}
