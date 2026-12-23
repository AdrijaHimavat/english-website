"use server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {askSheet, type SheetReply} from "@/lib/student-sheet";
import {SESSION_DAYS, STUDENT_COOKIE, sealStudent, sheetMode, type Student} from "@/lib/session-cookie";
import {safeNext} from "@/lib/next-path";

export type EmailState = {step: "email" | "details" | "code"; email: string; name: string; whatsapp: string; error?: string};

const SAY: Record<string, string> = {
  email: "Please check your email address.",
  removed: "This account has been closed. Please write to us from the contact page.",
  toomany: "Too many codes for this email. Please try again in an hour.",
  quota: "We can't send more codes today. Please try again tomorrow.",
  wrong: "That code doesn't match. Please check the newest email from us.",
  expired: "That code no longer works. Please ask for a new one.",
};
const LATER = "We can't reach the server right now. Please try again in a minute.";

async function enter(r: SheetReply, form: FormData): Promise<never> {
  (await cookies()).set(STUDENT_COOKIE, sealStudent(r.user as Student), {httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400});
  redirect(safeNext(form.get("next")) || (r.isNew ? "/auth/welcome" : "/my-learning"));
}

export async function emailAuth(prev: EmailState, form: FormData): Promise<EmailState> {
  const field = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  const go = field("go", 10);
  const s: EmailState = {
    step: prev.step,
    email: (field("email", 200) || prev.email).toLowerCase(),
    name: field("full_name", 70) || prev.name,
    whatsapp: form.has("whatsapp") ? field("whatsapp", 30) : prev.whatsapp,
  };
  if (!sheetMode) return {...s, error: LATER};
  if (go === "back") return {...s, step: "email"};
  if (prev.step === "code" && go !== "again") {
    const r = await askSheet({action: "verify", email: s.email, code: field("code", 12)});
    if (!r.ok) return {...s, error: SAY[r.code || ""] || LATER};
    return enter(r, form);
  }
  if (prev.step === "details" && s.name.length < 2) return {...s, error: "Please enter your name."};
  if (s.whatsapp && !/^\+?[0-9\s()-]{7,25}$/.test(s.whatsapp)) return {...s, error: "Please check your WhatsApp number."};
  const r = await askSheet({action: "start", email: s.email, name: prev.step === "email" ? "" : s.name, whatsapp: s.whatsapp});
  if (!r.ok) return {...s, error: SAY[r.code || ""] || LATER};
  // The sheet decides: straight in with the email, or first a code (LOGIN_CODE in apps-script/Students.gs).
  if (r.step === "in") return enter(r, form);
  return {...s, step: r.step === "details" ? "details" : "code"};
}
