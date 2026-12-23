import {createPublicKey, verify} from "node:crypto";

// Student accounts live in a Google Sheet that only Grow Me Studio can reach. Studio signs each session;
// this site checks it with the public key below, so it holds no secret. STUDENT_ACCOUNTS=supabase switches back.
export const sheetMode = process.env.STUDENT_ACCOUNTS !== "supabase";
export const studentApi = process.env.STUDENT_API_URL || "https://growme-studio.vercel.app/api/site";
const PUBLIC_KEY = process.env.STUDENT_PUBLIC_KEY || "MCowBQYDK2VwAyEAVy0cjVWkJfRB8j1mEE1SI94Q5LJ8HS4AOOIbsQBqXts";
export const STUDENT_COOKIE = "gm-student";
export const SESSION_DAYS = 180;
export type Student = {id: string; name: string; email: string};

const key = createPublicKey({key: Buffer.from(PUBLIC_KEY, "base64url"), format: "der", type: "spki"});

export function openStudent(value: string | undefined): Student | null {
  if (!sheetMode || !value) return null;
  const [body, signature] = value.split(".");
  if (!body || !signature) return null;
  try {
    if (!verify(null, Buffer.from(body), key, Buffer.from(signature, "base64url"))) return null;
    const s = JSON.parse(Buffer.from(body, "base64url").toString());
    return s.exp > Date.now() ? {id: s.id, name: s.name, email: s.email} : null;
  } catch { return null; }
}
