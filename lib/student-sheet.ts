import "server-only";
import {cookies} from "next/headers";
import {STUDENT_COOKIE, studentApi} from "@/lib/session-cookie";

export type SheetReply = {ok: boolean; code?: string; [key: string]: unknown};

/** Asks the Google Sheet, through Grow Me Studio, which holds the key. Every action is safe to repeat, so a lost answer is tried once more. */
export async function askSheet(body: Record<string, unknown>): Promise<SheetReply> {
  const session = (await cookies()).get(STUDENT_COOKIE)?.value;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(studentApi, {
        method: "POST",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({...body, session}),
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      const reply = JSON.parse(await r.text()) as SheetReply;
      if (typeof reply.ok === "boolean") return reply;
      console.error("students", body.action, "attempt", i + 1, r.status);
    } catch (e) {
      console.error("students", body.action, "attempt", i + 1, e instanceof Error ? e.name : "failed");
    }
  }
  return {ok: false, code: "down"};
}
