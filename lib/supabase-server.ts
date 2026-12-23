import {cache} from "react";
import {cookies} from "next/headers";
import {createServerClient} from "@supabase/ssr";
import {supabaseKey, supabaseUrl} from "@/lib/supabase-env";
import {outageAwareFetch} from "@/lib/supabase-outage";

type CookieItem = {name: string; value: string; options?: Record<string, unknown>};

export async function supabaseWithOutage() {
  const jar = await cookies();
  const outage = outageAwareFetch();
  const sb = createServerClient(supabaseUrl, supabaseKey, {
    global: {fetch: outage.fetch},
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items: CookieItem[]) {
        if (outage.down) return; // never drop a session because the server is down
        items.forEach(({name, value, options}) => {
          try { jar.set(name, value, options); } catch { /* pages can't set cookies; proxy.ts refreshes them */ }
        });
      },
    },
  });
  return {sb, outage};
}

export async function serverSupabase() {
  return (await supabaseWithOutage()).sb;
}

/** The signed-in member, looked up once per request. `down` means we could not check. */
export const currentUser = cache(async () => {
  const {sb, outage} = await supabaseWithOutage();
  const {data: {user}} = await sb.auth.getUser();
  return {sb, user, down: !user && outage.down};
});

export function memberName(user: {email?: string; user_metadata?: Record<string, unknown>} | null): string | null {
  if (!user) return null;
  const full = user.user_metadata?.full_name ?? user.user_metadata?.name;
  return (typeof full === "string" && full.trim().slice(0, 70)) || user.email?.split("@")[0] || null;
}
