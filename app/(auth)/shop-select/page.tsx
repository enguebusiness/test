import { redirect } from "next/navigation";

// With SQLite auth, each admin session is scoped to a single shop.
// Multi-shop selection is no longer needed — redirect straight to the dashboard.
export default function ShopSelectPage() {
  redirect("/admin/dashboard");
}
