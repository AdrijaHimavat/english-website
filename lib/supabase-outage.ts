// Tells "the database is unreachable" apart from "this login is not valid".
// Without this, supabase-js treats a paused or over-quota project (HTTP 402) as an invalid
// session and deletes the member's cookies, so an outage would sign everybody out.
export type Outage = {down: boolean; fetch: typeof fetch};

export function outageAwareFetch(): Outage {
  const state: Outage = {
    down: false,
    fetch: async (input, init) => {
      try {
        const res = await fetch(input, {...init, signal: init?.signal ?? AbortSignal.timeout(8000)});
        if (res.status !== 402 && res.status !== 429 && res.status < 500) return res;
        state.down = true;
        if (res.status === 429) return res;
      } catch {
        state.down = true;
      }
      // One fixed, non-retryable answer: supabase-js retries 5xx for up to 30 seconds, which would hang the page.
      return new Response(JSON.stringify({message: "Service unavailable"}), {status: 402, headers: {"content-type": "application/json"}});
    },
  };
  return state;
}
