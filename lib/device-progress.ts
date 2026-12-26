// Course progress of visitors without an account. It stays in this browser and moves to the account if they sign in later.
import {saveWatchProgress, setLessonCompleted} from "@/app/my-learning/progress-actions";

type Item = {p: number; done: boolean; at: number};
const KEY = "gm-course-progress";

export function deviceProgress(): Record<string, Item> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch { return {}; }
}
function store(all: Record<string, Item>): boolean {
  try {
    if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all)); else localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}
export function deviceWatch(slug: string, percent: number): {ok: boolean; completed: boolean} {
  const all = deviceProgress(), p = Math.max(all[slug]?.p || 0, Math.min(100, Math.round(percent)));
  const done = all[slug]?.done || p >= 90;
  return {ok: store({...all, [slug]: {p, done, at: Date.now()}}), completed: done};
}
export function deviceComplete(slug: string, done: boolean): {ok: boolean} {
  const all = deviceProgress();
  if (done) all[slug] = {p: all[slug]?.p || 0, done, at: Date.now()}; else delete all[slug];
  return {ok: store(all)};
}

let moving: Promise<number> | null = null;
/** Moves this browser's progress into the signed-in account. An item leaves the browser only once the account has it. */
export function moveToAccount(): Promise<number> {
  return (moving ||= move().finally(() => { moving = null; }));
}
async function move() {
  let moved = 0;
  for (const [slug, item] of Object.entries(deviceProgress())) {
    const r = await (item.done ? setLessonCompleted(slug, true) : saveWatchProgress(slug, item.p)).catch(() => ({ok: false}));
    if (!r.ok) break;
    const all = deviceProgress(); delete all[slug]; store(all);
    moved++;
  }
  return moved;
}
