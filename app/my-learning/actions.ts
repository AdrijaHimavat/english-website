"use server";
import {redirect} from "next/navigation";
import {setLessonCompleted} from "./progress-actions";

/** Used by the dashboard form, so it also works before JavaScript has loaded. */
export async function setLessonComplete(form: FormData) {
  const r = await setLessonCompleted(String(form.get("lessonId") || ""), form.get("complete") === "true");
  if (!r.ok) redirect("/my-learning?error=save");
}
