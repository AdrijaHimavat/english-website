"use server";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/supabase-server";
import {releasedLessons} from "@/lib/released-lessons";

const COURSE = "instagram-growth";
const isLesson = (id: string) => releasedLessons.some((l) => l.slug === id);

export type LessonState = {signedIn: boolean; unavailable?: boolean; completed: boolean; percent: number; doneCount: number; total: number};

/** Current state of one lesson for the signed-in member (used by the lesson page). */
export async function getLessonState(lessonId: string): Promise<LessonState> {
  const total = releasedLessons.length;
  const {sb, user, down} = await currentUser();
  if (down) return {signedIn: false, unavailable: true, completed: false, percent: 0, doneCount: 0, total};
  if (!user || !isLesson(lessonId)) return {signedIn: !!user, completed: false, percent: 0, doneCount: 0, total};
  const [{data: done, error: e1}, {data: watch, error: e2}] = await Promise.all([
    sb.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("course_slug", COURSE),
    sb.from("lesson_watch").select("percent").eq("user_id", user.id).eq("course_slug", COURSE).eq("lesson_id", lessonId).maybeSingle(),
  ]);
  if (e1 || e2) return {signedIn: true, unavailable: true, completed: false, percent: 0, doneCount: 0, total};
  const ids = new Set((done || []).map((r) => r.lesson_id));
  const doneCount = releasedLessons.filter((l) => ids.has(l.slug)).length;
  return {signedIn: true, completed: ids.has(lessonId), percent: watch?.percent ?? 0, doneCount, total};
}

/** Saves how far the member has watched (never goes backwards). Auto-completes at 90%. */
export async function saveWatchProgress(lessonId: string, percent: number): Promise<{ok: boolean; completed: boolean}> {
  const {sb, user} = await currentUser();
  if (!user || !isLesson(lessonId) || !Number.isFinite(percent)) return {ok: false, completed: false};
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const {data: existing, error: readError} = await sb.from("lesson_watch").select("percent").eq("user_id", user.id).eq("course_slug", COURSE).eq("lesson_id", lessonId).maybeSingle();
  if (readError) return {ok: false, completed: false};
  if (!existing || p > existing.percent) {
    const {error} = await sb.from("lesson_watch").upsert({user_id: user.id, course_slug: COURSE, lesson_id: lessonId, percent: p, updated_at: new Date().toISOString()}, {onConflict: "user_id,course_slug,lesson_id"});
    if (error) return {ok: false, completed: false};
  }
  if (p >= 90) {
    const {error} = await sb.from("lesson_progress").upsert({user_id: user.id, course_slug: COURSE, lesson_id: lessonId, completed_at: new Date().toISOString()}, {onConflict: "user_id,course_slug,lesson_id", ignoreDuplicates: true});
    if (error) return {ok: false, completed: false};
    revalidatePath("/my-learning");
    return {ok: true, completed: true};
  }
  return {ok: true, completed: false};
}

/** Manual complete / undo from the lesson page. */
export async function setLessonCompleted(lessonId: string, complete: boolean): Promise<{ok: boolean}> {
  const {sb, user} = await currentUser();
  if (!user || !isLesson(lessonId)) return {ok: false};
  const q = complete
    ? sb.from("lesson_progress").upsert({user_id: user.id, course_slug: COURSE, lesson_id: lessonId, completed_at: new Date().toISOString()}, {onConflict: "user_id,course_slug,lesson_id"})
    : sb.from("lesson_progress").delete().eq("user_id", user.id).eq("course_slug", COURSE).eq("lesson_id", lessonId);
  const {error} = await q;
  revalidatePath("/my-learning");
  return {ok: !error};
}
