import {instagramModules} from "./instagram-modules";
import {releasedLessons} from "./released-lessons";

// The first lessons have hand-made pages; their place in the syllabus is "topic-lesson".
const firstLessons: Record<string, string> = {
  "0-0": "introduction", "1-0": "menus-settings", "2-0": "security", "3-0": "first-1000", "4-0": "edits-app",
  "5-0": "golden-triangle", "6-0": "algorithm", "7-0": "page-subject-identification", "7-1": "interaction-rules",
  "7-2": "following-explore-architecture", "7-3": "interaction-techniques", "8-0": "health-score", "8-1": "bounce-rate",
};
/** Every topic with its lessons; a lesson without a slug is not published yet. */
export const syllabus = instagramModules.map((m, i) => {
  const lessons = m.lessons.map((l, j) => ({title: l.title, slug: firstLessons[`${i}-${j}`] ?? l.slug}));
  return {title: m.title, lessons, ready: lessons.filter((l) => l.slug).length};
});
export const lessonPath = (slug: string) => `/courses/instagram-growth/${slug}`;
export const totalReady = releasedLessons.length;
