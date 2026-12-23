"use server";
import {randomUUID} from "node:crypto";
import {askSheet} from "@/lib/student-sheet";

export type FormResult = {ok: boolean; error?: string};
const WRITE = "Please try again, or write to grow37me@gmail.com.";
const SAY: Record<string, string> = {email: "Please check your email address.", toomany: `We are getting a lot of messages right now. ${WRITE}`, message: "Please add your name and a few more words."};
const result = (r: {ok: boolean; code?: string}, failed: string): FormResult => (r.ok ? {ok: true} : {ok: false, error: SAY[r.code || ""] || failed});

export async function subscribe(email: string): Promise<FormResult> {
  return result(await askSheet({action: "newsletter", email: String(email).trim().slice(0, 254)}), `We could not save your email. ${WRITE}`);
}

export async function sendMessage(form: FormData): Promise<FormResult> {
  const field = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  if (field("website", 1)) return {ok: true}; // only robots fill this in
  return result(await askSheet({action: "message", name: field("name", 90), email: field("email", 254), message: field("message", 4000), op: randomUUID()}), `We couldn’t save your message. ${WRITE}`);
}
