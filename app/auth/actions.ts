"use server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {supabaseWithOutage} from "@/lib/supabase-server";
import {safeNext} from "@/lib/next-path";
import {STUDENT_COOKIE} from "@/lib/session-cookie";

export type AuthState = {error?: string; notice?: string; email?: string; name?: string; whatsapp?: string};

const MESSAGES: Record<string, string> = {
  user_already_exists: "This email already has an account. Please sign in instead.",
  email_exists: "This email already has an account. Please sign in instead.",
  invalid_credentials: "The email or password doesn't match. Please check both and try again.",
  email_not_confirmed: "Please confirm your email first. Look for our message in your inbox or spam folder.",
  weak_password: "Please choose a stronger password.",
  email_address_invalid: "Please check your email address.",
  over_request_rate_limit: "Too many tries. Please wait a minute and try again.",
  over_email_send_rate_limit: "Too many sign-ups at the moment. Please try again in an hour.",
};

export async function authAction(_: AuthState, form: FormData): Promise<AuthState> {
  const signup = form.get("mode") === "signup";
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  const name = String(form.get("full_name") || "").trim().slice(0, 70);
  const whatsapp = String(form.get("whatsapp") || "").trim().slice(0, 30);
  const next = safeNext(form.get("next"));
  const back = {email, name, whatsapp};
  if (!email || !password) return {...back, error: "Please enter your email and password."};
  if (signup && name.length < 2) return {...back, error: "Please enter your name."};
  if (signup && whatsapp && !/^\+?[0-9\s()-]{7,25}$/.test(whatsapp)) return {...back, error: "Please check your WhatsApp number."};

  const {sb, outage} = await supabaseWithOutage();
  const {data, error} = signup
    ? await sb.auth.signUp({email, password, options: {data: {full_name: name, whatsapp_number: whatsapp}}})
    : await sb.auth.signInWithPassword({email, password});
  if (error) {
    const known = MESSAGES[error.code || ""];
    if (!known) console.error("auth", signup ? "signup" : "login", error.status, error.code);
    if (outage.down && !known) return {...back, error: "We can't reach the server right now. Your account is safe. Please try again later."};
    return {...back, error: known || "We couldn't complete that request. Please check your details."};
  }
  if (!data.session) return {...back, notice: "Almost there! We sent you an email. Open it to confirm your account, then sign in."};
  redirect(next || (signup ? "/auth/welcome" : "/my-learning"));
}

export async function signOut() {
  const jar = await cookies();
  if (jar.getAll().some((c) => c.name.startsWith("sb-"))) await (await supabaseWithOutage()).sb.auth.signOut();
  // Always leave this device, even when the server could not be reached.
  jar.delete(STUDENT_COOKIE);
  jar.getAll().filter((c) => c.name.startsWith("sb-")).forEach((c) => jar.delete(c.name));
  redirect("/auth");
}
