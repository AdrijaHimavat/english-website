import "server-only";

export type SheetReply = {ok: boolean; code?: string; [key: string]: unknown};

/** Asks the Google Sheet. Every action is safe to repeat, so a lost or broken answer is tried once more. */
export async function askSheet(body: Record<string, unknown>): Promise<SheetReply> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(process.env.SHEET_API_URL!, {
        method: "POST",
        headers: {"content-type": "text/plain;charset=utf-8"},
        body: JSON.stringify({...body, secret: process.env.SHEET_API_SECRET}),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
      const reply = JSON.parse(await r.text()) as SheetReply;
      if (!reply.ok && (reply.code === "error" || reply.code === "denied")) console.error("sheet", body.action, reply.code, reply.detail);
      return reply;
    } catch (e) {
      console.error("sheet", body.action, "attempt", i + 1, e instanceof Error ? e.name : "failed");
    }
  }
  return {ok: false, code: "down"};
}
