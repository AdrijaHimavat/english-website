import {NextResponse, type NextRequest} from "next/server";
import {createServerClient} from "@supabase/ssr";
import {supabaseKey, supabaseUrl} from "@/lib/supabase-env";
import {outageAwareFetch} from "@/lib/supabase-outage";

type CookieItem = {name: string; value: string; options?: Record<string, unknown>};

// Keeps members of the Supabase accounts signed in: pages can't write cookies, so an expired session is refreshed here.
// Every lesson is open to everyone, so nothing is locked here.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request});
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"))) return response;
  const outage = outageAwareFetch();
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    global: {fetch: outage.fetch},
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items: CookieItem[]) {
        if (outage.down) return;
        items.forEach(({name, value}) => request.cookies.set(name, value));
        response = NextResponse.next({request});
        items.forEach(({name, value, options}) => response.cookies.set(name, value, options));
      },
    },
  });
  // Only talks to the server when the session needs refreshing.
  await supabase.auth.getSession();
  return response;
}

export const config = {matcher: ["/((?!api/|_next/|_vercel/|.*\\.[a-z0-9]+$).*)"]};
