"use client";
import {useEffect, useState} from "react";
import Link from "next/link";
import {ArrowRight, Check, ChevronDown, Clock, PlayCircle} from "lucide-react";
import {lessonPath, syllabus} from "@/lib/lesson-links";
import {releasedLessons} from "@/lib/released-lessons";
import {deviceProgress} from "@/lib/device-progress";
import {getCourseProgress} from "@/app/my-learning/progress-actions";

export function InstagramCurriculum({signedIn = false}: {signedIn?: boolean}) {
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [last, setLast] = useState<string | null>(null);

  // The page shows at once; ticks arrive from the account, or from this browser for visitors.
  useEffect(() => {
    let live = true;
    const show = (finished: string[], recent: string | null) => { if (live) { setDone(finished); setLast(recent); } };
    if (signedIn) getCourseProgress().then((p) => p && show(p.done, p.recent)).catch(() => {});
    else {
      const items = Object.entries(deviceProgress()).sort((a, b) => b[1].at - a[1].at);
      show(items.filter(([, x]) => x.done).map(([slug]) => slug), items.find(([, x]) => !x.done && x.p > 0)?.[0] ?? null);
    }
    return () => { live = false; };
  }, [signedIn]);

  const finished = releasedLessons.filter((l) => done.includes(l.slug)).length;
  const next = releasedLessons.find((l) => l.slug === last && !done.includes(l.slug)) || releasedLessons.find((l) => !done.includes(l.slug));
  const started = finished > 0 || !!last;

  return (
    <section className="syllabus" aria-label="All course topics">
      <div className="syllabus-heading"><div>
        <span className="eyebrow">FULL COURSE INDEX</span><h2>All course topics</h2>
        <p>Every lesson is free and open. No account needed. Choose a topic to see its lessons.</p>
      </div></div>
      {next && <Link href={lessonPath(next.slug)} className="gm-next-lesson">
        <PlayCircle size={30}/>
        <span><small>{started ? `Continue · ${finished} of ${releasedLessons.length} lessons done` : "Start here"}</small><b>{next.title}</b></span>
        <ArrowRight size={20}/>
      </Link>}
      <div className="syllabus-list">
        {syllabus.map((m, i) => {
          const isOpen = open.includes(i), seen = m.lessons.filter((l) => l.slug && done.includes(l.slug)).length;
          return <div className="syllabus-module" key={i}>
            <button type="button" className="syllabus-toggle" aria-expanded={isOpen} onClick={() => setOpen((now) => isOpen ? now.filter((n) => n !== i) : [...now, i])}>
              <span className="syllabus-number">{String(i + 1).padStart(2, "0")}</span>
              <span className="syllabus-title">{m.title}</span>
              <span className={`syllabus-count ${m.ready ? "" : "is-soon"}`}>{!m.ready ? "Coming soon" : seen ? `${seen} of ${m.ready} done` : `${m.ready} ${m.ready === 1 ? "lesson" : "lessons"}`}</span>
              <ChevronDown className={isOpen ? "syllabus-chevron is-open" : "syllabus-chevron"} size={20}/>
            </button>
            {isOpen && <div className="syllabus-parts">{m.lessons.map((lesson, j) => lesson.slug
              ? <Link className="syllabus-part gm-part-link" key={j} href={lessonPath(lesson.slug)}>
                  {done.includes(lesson.slug) ? <span className="gm-part-done"><Check size={14} aria-label="Completed"/></span> : <PlayCircle size={20} strokeWidth={1.6}/>}
                  <span>{lesson.title}</span><span className="syllabus-watch">{done.includes(lesson.slug) ? "Watch again" : "Watch"}</span>
                </Link>
              : <div className="syllabus-part is-soon" key={j}><Clock size={18} strokeWidth={1.6}/><span>{lesson.title}</span><span className="syllabus-soon">Coming soon</span></div>)}
            </div>}
          </div>;
        })}
      </div>
    </section>
  );
}
