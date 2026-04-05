import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Rafraîchit la session (critique pour @supabase/ssr)
  const { data: { user } } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Défense en profondeur : bloquer /api/admin/* sans cookie de session
  if (pathname.startsWith("/api/admin/")) {
    const hasCookie = Array.from(request.cookies.getAll()).some(
      (c) => c.name.includes("supabase") || c.name.startsWith("sb-")
    );
    if (!hasCookie) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }
  }

  // Protection des routes admin (via rewrite, elles sont réellement à /dashboard etc.)
  const isAdminRoute = pathname.startsWith("/admin");
  if (isAdminRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Protection des routes supergestion59 — rôle strict requis
  const isSuperRoute = pathname.startsWith("/supergestion59");
  if (isSuperRoute) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    if (user.app_metadata?.role !== "supergestion59") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("error", "forbidden");
      return NextResponse.redirect(url);
    }
  }

  // Redirection si déjà connecté sur la page de login
  const isLoginPage = pathname === "/login";
  if (isLoginPage && user) {
    const role = user.app_metadata?.role ?? "";
    const url = request.nextUrl.clone();
    if (role === "supergestion59") {
      url.pathname = "/supergestion59/dashboard";
    } else if (role === "seller") {
      url.pathname = "/seller-select";
    } else {
      const shopIds: string[] = user.app_metadata?.shop_ids ?? [];
      url.pathname = shopIds.length > 1 ? "/shop-select" : "/admin/dashboard";
    }
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js|api/wallet|api/customers/optin|api/customers/unsubscribe|api/push|api/register|welcome|unsubscribe|seller-select|shop-select|setup-2fa|register|auth/callback).*)",
  ],
};
