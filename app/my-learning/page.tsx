import Link from "next/link";
import {Suspense} from "react";
import {redirect} from "next/navigation";
import {ArrowRight, BookOpen, CalendarCheck, Check, ChevronDown, PlayCircle, Sparkles} from "lucide-react";
import {currentUser, memberName} from "@/lib/supabase-server";
import {signOut} from "@/app/auth/actions";
import {setLessonComplete} from "./actions";
import {readProgress} from "@/lib/progress";
import {releasedLessons} from "@/lib/released-lessons";
import {instagramModules} from "@/lib/instagram-modules";
import {ServiceNotice} from "@/components/service-notice";
import {DeviceSync} from "@/components/device-sync";
import "../courses/courses.css";

export const metadata = {title: "My Learning", robots: {index: false}};

export default async function MyLearning({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const {sb, user, down} = await currentUser();
  if (down) return <ServiceNotice retry="/my-learning"/>;
  if (!user) redirect("/auth?next=/my-learning");
  const q = await searchParams;
  // The sheet can take a few seconds: say so instead of leaving the last page on screen.
  return <Suspense fallback={<Opening/>}><Dashboard sb={sb} user={user} failed={!!q.error}/></Suspense>;
}

function Opening() {
  return (
    <div className="gm-loading" role="status">
      <span className="gm-loading-dot" aria-hidden="true"/>
      <b>Opening your lessons…</b>
      <p>This takes a few seconds.</p>
    </div>
  );
}

type Member = Awaited<ReturnType<typeof currentUser>>;
async function Dashboard({sb, user, failed}: {sb: Member["sb"]; user: NonNullable<Member["user"]>; failed: boolean}) {
  const progress = await readProgress(sb, user);
  if (progress.gone) return <ServiceNotice retry="/contact" closed/>;
  // Never show 0% because a request failed.
  if (!progress.ok) return <ServiceNotice retry="/my-learning"/>;

  const {completed, watch} = progress;
  const watched = new Map(watch.map((r) => [r.lesson_id, r.percent]));
  const lessons = releasedLessons.map((l, i) => {
    const done = completed.has(l.slug);
    return {...l, n: i + 1, done, pct: done ? 100 : watched.get(l.slug) ?? 0};
  });
  const total = lessons.length;
  const doneCount = lessons.filter((l) => l.done).length;
  const percent = Math.round((doneCount / total) * 100);
  // The lesson watched most recently and not finished, otherwise the first one still open.
  const recent = watch.find((r) => !completed.has(r.lesson_id) && r.percent > 0 && lessons.some((l) => l.slug === r.lesson_id));
  const nextUp = lessons.find((l) => l.slug === recent?.lesson_id) || lessons.find((l) => !l.done);
  const modules = [...new Set(lessons.map((l) => l.module))].map((m) => {
    const items = lessons.filter((l) => l.module === m);
    return {m, title: instagramModules[m - 1]?.title ?? `Module ${m}`, items, done: items.filter((l) => l.done).length};
  });
  const finished = modules.filter((x) => x.done === x.items.length).length;

  return (
    <div className="course-shell">
      <section className="dashboard-hero gm-dash-hero">
        <div className="container gm-dash-hero-inner">
          <div>
            <span className="eyebrow">MY LEARNING</span>
            <h1>Hi, {memberName(user)}.</h1>
            <p>{doneCount === 0 ? "Your first lesson is ready." : doneCount === total ? "You finished the whole course." : `${doneCount} of ${total} lessons done, ${finished} of ${modules.length} topics finished.`}</p>
          </div>
          <div className="gm-dash-ring" style={{["--p" as string]: percent}} role="img" aria-label={`${percent}% of the course completed`}>
            <div><b>{percent}%</b><span>completed</span></div>
          </div>
        </div>
      </section>

      <div className="container gm-dash">
        {failed && <p role="alert" className="gm-dash-alert">We couldn&apos;t save that change. Please try again.</p>}
        <DeviceSync/>
        {nextUp ? (
          <Link href={`/courses/instagram-growth/${nextUp.slug}`} className="gm-dash-continue">
            <span className="gm-dash-continue-icon"><PlayCircle size={30}/></span>
            <div className="gm-dash-continue-body">
              <span className="eyebrow">{nextUp.pct > 0 ? "CONTINUE" : "UP NEXT"} · LESSON {nextUp.n}</span>
              <h2>{nextUp.title}</h2>
              {nextUp.pct > 0 && <><div className="gm-mini-bar"><i style={{width: `${nextUp.pct}%`}}/></div><small>{nextUp.pct}% watched</small></>}
            </div>
            <span className="gm-dash-continue-cta">{nextUp.pct > 0 ? "Continue" : "Start"} <ArrowRight size={18}/></span>
          </Link>
        ) : (
          <div className="gm-dash-continue">
            <span className="gm-dash-continue-icon"><Sparkles size={30}/></span>
            <div className="gm-dash-continue-body"><span className="eyebrow">COURSE COMPLETE</span><h2>You finished every lesson. Amazing work!</h2></div>
          </div>
        )}

        <div className="gm-dash-head"><h2>Course topics</h2><Link href="/courses" className="text-button">Full curriculum <ArrowRight size={16}/></Link></div>
        <p className="gm-dash-note">Most lessons complete by themselves when you finish the video. You can also tap the circle.</p>
        <div className="gm-topics">
          {modules.map((x) => (
            <details key={x.m} className="gm-topic" open={x.m === nextUp?.module}>
              <summary>
                <span className={`gm-topic-no ${x.done === x.items.length ? "is-done" : ""}`}>{x.done === x.items.length ? <Check size={18}/> : x.m}</span>
                <span className="gm-topic-title"><b>{x.title}</b><small>{x.done} of {x.items.length} {x.items.length === 1 ? "lesson" : "lessons"}</small></span>
                <span className="gm-mini-bar" aria-hidden="true"><i style={{width: `${Math.round((x.done / x.items.length) * 100)}%`}}/></span>
                <ChevronDown size={18} className="gm-topic-chevron"/>
              </summary>
              <ul>
                {x.items.map((l) => (
                  <li key={l.slug} className={l.done ? "is-done" : ""}>
                    <form action={setLessonComplete}>
                      <input type="hidden" name="lessonId" value={l.slug}/>
                      <button type="submit" name="complete" value={l.done ? "false" : "true"} className="gm-tick" aria-label={`${l.done ? "Mark as not done" : "Mark as done"}: ${l.title}`}>{l.done && <Check size={16}/>}</button>
                    </form>
                    <Link href={`/courses/instagram-growth/${l.slug}`}>
                      <span>{l.title}</span>
                      <small>{l.done ? "Watch again" : l.pct > 0 ? `${l.pct}% watched` : "Watch"} <ArrowRight size={14}/></small>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <Link href="/pricing" className="gm-dash-studio">
          <CalendarCheck size={26}/>
          <span><b>Ready to put the lessons to work?</b><small>Grow Me Studio gives you a daily Instagram plan for your own page.</small></span>
          <ArrowRight size={18}/>
        </Link>
        <div className="gm-dash-foot">
          <Link href="/courses" className="text-button"><BookOpen size={17}/> Course overview</Link>
          <form action={signOut}><button type="submit" className="gm-dash-toggle">Sign out</button></form>
        </div>
      </div>
    </div>
  );
}
