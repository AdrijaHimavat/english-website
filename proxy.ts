import {NextResponse, type NextRequest} from "next/server";
import {createServerClient} from "@supabase/ssr";
import {supabaseKey, supabaseUrl} from "@/lib/supabase-env";
import {outageAwareFetch} from "@/lib/supabase-outage";
import {STUDENT_COOKIE, openStudent, sheetMode} from "@/lib/session-cookie";

type CookieItem = {name: string; value: string; options?: Record<string, unknown>};

// 1) Keeps the member signed in: pages can't write cookies, so an expired session is refreshed here.
// 2) Lessons other than the introduction need an account.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/$/, "");
  const lesson = path.startsWith("/courses/instagram-growth/") && path !== "/courses/instagram-growth/introduction";
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  let response = NextResponse.next({request});
  if (sheetMode && lesson && openStudent(request.cookies.get(STUDENT_COOKIE)?.value)) return response;
  if (hasSession) {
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
    // getSession only talks to the server when the session needs refreshing.
    const signedIn = lesson ? !!(await supabase.auth.getUser()).data.user : (await supabase.auth.getSession(), true);
    if (!(sheetMode && lesson) && (signedIn || outage.down)) return response;
  }
  if (!lesson) return response;

  const target = new URL("/auth", request.url);
  target.searchParams.set("mode", "signup");
  target.searchParams.set("next", path);
  const redirect = NextResponse.redirect(target);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {matcher: ["/((?!api/|_next/|_vercel/|.*\\.[a-z0-9]+$).*)"]};
