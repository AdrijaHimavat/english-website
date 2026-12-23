import "server-only";
import {currentUser} from "@/lib/supabase-server";
import {sheetMode} from "@/lib/session-cookie";
import {askSheet} from "@/lib/student-sheet";
import {releasedLessons} from "@/lib/released-lessons";

const COURSE = "instagram-growth";
const KEY = {onConflict: "user_id,course_slug,lesson_id"};
export type Progress = {ok: boolean; gone?: boolean; completed: Set<string>; watch: {lesson_id: string; percent: number}[]};
type User = NonNullable<Awaited<ReturnType<typeof currentUser>>["user"]>;
type Sb = Awaited<ReturnType<typeof currentUser>>["sb"];

/** Finished lessons, and how far each was watched (most recent first). */
export async function readProgress(sb: Sb, user: User): Promise<Progress> {
  if (sheetMode) {
    const r = await askSheet({action: "me", id: user.id});
    if (!r.ok) return {ok: false, gone: r.code === "gone" || r.code === "removed", completed: new Set(), watch: []};
    const list = (r.lessons as {id: string; percent: number; done: boolean; at: number}[]).sort((a, b) => b.at - a.at);
    return {ok: true, completed: new Set(list.filter((l) => l.done).map((l) => l.id)), watch: list.map((l) => ({lesson_id: l.id, percent: l.percent}))};
  }
  const [done, watch] = await Promise.all([
    sb.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("course_slug", COURSE),
    sb.from("lesson_watch").select("lesson_id,percent,updated_at").eq("user_id", user.id).eq("course_slug", COURSE).order("updated_at", {ascending: false}),
  ]);
  return {ok: !done.error && !watch.error, completed: new Set((done.data || []).map((r) => r.lesson_id as string)), watch: watch.data || []};
}

const about = (user: User, lesson: string) => ({id: user.id, lesson, title: releasedLessons.find((l) => l.slug === lesson)?.title, total: releasedLessons.length});

/** Saves the furthest point watched. Never goes backwards; 90% completes the lesson. */
export async function writeWatch(sb: Sb, user: User, lesson: string, percent: number): Promise<{ok: boolean; completed: boolean}> {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  if (sheetMode) {
    const r = await askSheet({action: "watch", ...about(user, lesson), percent: p});
    return {ok: r.ok, completed: r.completed === true};
  }
  const no = {ok: false, completed: false}, row = {user_id: user.id, course_slug: COURSE, lesson_id: lesson};
  const {data: existing, error: readError} = await sb.from("lesson_watch").select("percent").eq("user_id", user.id).eq("course_slug", COURSE).eq("lesson_id", lesson).maybeSingle();
  if (readError) return no;
  if (!existing || p > existing.percent) {
    const {error} = await sb.from("lesson_watch").upsert({...row, percent: p, updated_at: new Date().toISOString()}, KEY);
    if (error) return no;
  }
  if (p < 90) return {ok: true, completed: false};
  const {error} = await sb.from("lesson_progress").upsert({...row, completed_at: new Date().toISOString()}, {...KEY, ignoreDuplicates: true});
  return error ? no : {ok: true, completed: true};
}

export async function writeCompleted(sb: Sb, user: User, lesson: string, done: boolean): Promise<boolean> {
  if (sheetMode) return (await askSheet({action: "complete", ...about(user, lesson), done})).ok;
  const {error} = done
    ? await sb.from("lesson_progress").upsert({user_id: user.id, course_slug: COURSE, lesson_id: lesson, completed_at: new Date().toISOString()}, KEY)
    : await sb.from("lesson_progress").delete().eq("user_id", user.id).eq("course_slug", COURSE).eq("lesson_id", lesson);
  return !error;
}
