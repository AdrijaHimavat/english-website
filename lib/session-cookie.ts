import {createHmac, timingSafeEqual} from "node:crypto";

// Student accounts kept in the Google Sheet. Off until both variables are set; the site then keeps using Supabase.
export const sheetMode = Boolean(process.env.SHEET_API_URL && process.env.SHEET_API_SECRET);
export const STUDENT_COOKIE = "gm-student";
export const SESSION_DAYS = 180;
export type Student = {id: string; name: string; email: string};

const sign = (body: string) => createHmac("sha256", "student-session:" + process.env.SHEET_API_SECRET).update(body).digest("base64url");

export function sealStudent(s: Student): string {
  const body = Buffer.from(JSON.stringify({...s, exp: Date.now() + SESSION_DAYS * 864e5})).toString("base64url");
  return body + "." + sign(body);
}

export function openStudent(value: string | undefined): Student | null {
  if (!sheetMode || !value) return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString());
    return s.exp > Date.now() ? {id: s.id, name: s.name, email: s.email} : null;
  } catch { return null; }
}
