"use server";
import {revalidatePath} from "next/cache";
import {currentUser} from "@/lib/supabase-server";
import {readProgress, writeCompleted, writeWatch} from "@/lib/progress";
import {releasedLessons} from "@/lib/released-lessons";

const isLesson = (id: string) => releasedLessons.some((l) => l.slug === id);

export type LessonState = {signedIn: boolean; unavailable?: boolean; completed: boolean; percent: number; doneCount: number; total: number};

/** Current state of one lesson for the signed-in member (used by the lesson page). */
export async function getLessonState(lessonId: string): Promise<LessonState> {
  const empty = {completed: false, percent: 0, doneCount: 0, total: releasedLessons.length};
  const {sb, user, down} = await currentUser();
  if (down) return {...empty, signedIn: false, unavailable: true};
  if (!user || !isLesson(lessonId)) return {...empty, signedIn: !!user};
  const p = await readProgress(sb, user);
  if (p.gone) return {...empty, signedIn: false};
  if (!p.ok) return {...empty, signedIn: true, unavailable: true};
  return {
    ...empty, signedIn: true, completed: p.completed.has(lessonId),
    percent: p.watch.find((w) => w.lesson_id === lessonId)?.percent ?? 0,
    doneCount: releasedLessons.filter((l) => p.completed.has(l.slug)).length,
  };
}

/** Saves how far the member has watched (never goes backwards). Auto-completes at 90%. */
export async function saveWatchProgress(lessonId: string, percent: number): Promise<{ok: boolean; completed: boolean}> {
  const {sb, user} = await currentUser();
  if (!user || !isLesson(lessonId) || !Number.isFinite(percent)) return {ok: false, completed: false};
  const r = await writeWatch(sb, user, lessonId, percent);
  if (r.completed) revalidatePath("/my-learning");
  return r;
}

/** Manual complete / undo from the lesson page. */
export async function setLessonCompleted(lessonId: string, complete: boolean): Promise<{ok: boolean}> {
  const {sb, user} = await currentUser();
  if (!user || !isLesson(lessonId)) return {ok: false};
  const ok = await writeCompleted(sb, user, lessonId, complete);
  revalidatePath("/my-learning");
  return {ok};
}

/** Finished lessons and the one being watched, for the course page. Null when there is nothing reliable to show. */
export async function getCourseProgress(): Promise<{done: string[]; recent: string | null} | null> {
  const {sb, user} = await currentUser();
  if (!user) return null;
  const p = await readProgress(sb, user);
  if (!p.ok) return null;
  return {done: [...p.completed], recent: p.watch.find((w) => w.percent > 0 && !p.completed.has(w.lesson_id))?.lesson_id ?? null};
}
