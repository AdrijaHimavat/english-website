"use client";
import Link from "next/link";
import {useEffect, useRef, useState} from "react";
import {ArrowLeft, ArrowRight, CheckCircle2, Circle, LayoutDashboard} from "lucide-react";
import {releasedLessons} from "@/lib/released-lessons";
import {getLessonState, saveWatchProgress, setLessonCompleted, type LessonState} from "@/app/my-learning/progress-actions";
import {deviceComplete, deviceProgress, deviceWatch, moveToAccount} from "@/lib/device-progress";

type YTPlayer = {getCurrentTime(): number; getDuration(): number; getPlayerState(): number};
declare global {
  interface Window {
    YT?: {Player: new (el: HTMLIFrameElement, opts: {events: Record<string, (e: {data: number}) => void>}) => YTPlayer; PlayerState: {ENDED: number; PLAYING: number}};
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; document.head.append(s);
    }
  });
}

export function LessonTracker({slug}: {slug: string}) {
  const index = releasedLessons.findIndex((l) => l.slug === slug);
  const lesson = releasedLessons[index];
  const prev = index > 0 ? releasedLessons[index - 1] : null;
  const next = index < releasedLessons.length - 1 ? releasedLessons[index + 1] : null;
  const [state, setState] = useState<LessonState | null>(null);
  const [percent, setPercent] = useState(0);
  const [tracking, setTracking] = useState<"youtube" | "manual" | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const saved = useRef(0);
  const guest = useRef<boolean | null>(null); // null until we know

  useEffect(() => {
    getLessonState(slug)
      .then(async (s) => {
        if (!s.signedIn && !s.unavailable) {
          const all = deviceProgress(), mine = all[slug];
          return {...s, completed: !!mine?.done, percent: mine?.p || 0, doneCount: releasedLessons.filter((l) => all[l.slug]?.done).length};
        }
        // Signed in after watching as a visitor: bring that progress along.
        return s.signedIn && !s.unavailable && Object.keys(deviceProgress()).length && (await moveToAccount()) ? getLessonState(slug) : s;
      })
      .then((s) => { guest.current = !s.signedIn && !s.unavailable; setState(s); setPercent((x) => Math.max(x, s.percent)); saved.current = Math.max(saved.current, s.percent); setProblem(!!s.unavailable); })
      .catch(() => setProblem(true));
  }, [slug]);

  // Track YouTube playback: remember the furthest point watched, auto-complete at 90%.
  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('iframe[src*="youtube"]');
    if (!frame) { setTracking("manual"); return; }
    setTracking("youtube");
    if (!frame.src.includes("enablejsapi=1")) frame.src += (frame.src.includes("?") ? "&" : "?") + "enablejsapi=1";
    // The embedded player reports playback through postMessage ("infoDelivery"); we read time and duration from those.
    let current = 0, duration = 0, furthest = 0, sending = false;
    // Sends the furthest point. If it moved on while we were saving, or a save failed, it goes out again.
    let retryAt = 0;
    const flush = async (force = false) => {
      if (guest.current === null || sending || Date.now() < retryAt || furthest <= saved.current) return;
      if (!force && furthest - saved.current < 10 && furthest < 90) return;
      sending = true;
      const p = furthest;
      const r = await (guest.current ? Promise.resolve(deviceWatch(slug, p)) : saveWatchProgress(slug, p)).catch(() => ({ok: false, completed: false}));
      sending = false;
      if (r.ok) saved.current = p; else retryAt = Date.now() + 15000;
      if (r.completed) setState((s) => (s && !s.completed ? {...s, completed: true, doneCount: s.doneCount + 1} : s));
      if (r.ok) flush(p < 90 && furthest >= 90);
    };
    const record = (ended = false) => {
      if (!duration && !ended) return;
      const p = ended ? 100 : Math.min(100, (current / duration) * 100);
      if (p > furthest) { furthest = p; setPercent((x) => Math.max(x, Math.round(p))); }
      flush(ended);
    };
    const onMessage = (ev: MessageEvent) => {
      if (ev.source !== frame.contentWindow || typeof ev.data !== "string") return;
      try {
        const msg = JSON.parse(ev.data);
        const info = msg.info || {};
        if (typeof info.duration === "number" && info.duration > 0) duration = info.duration;
        if (typeof info.currentTime === "number") { current = info.currentTime; record(); }
        if (info.playerState === 0) record(true); // 0 = ended
      } catch { /* not a player message */ }
    };
    // Leaving the page or switching apps: save the last few minutes too.
    const onHide = () => { if (document.visibilityState === "hidden") flush(true); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("message", onMessage);
    // Ask the player to start sending updates (same handshake the official API uses).
    let player: YTPlayer | null = null;
    loadYouTubeApi().then(() => { player = new window.YT!.Player(frame, {events: {}}); void player; });
    const hello = setInterval(() => frame.contentWindow?.postMessage(JSON.stringify({event: "listening", id: frame.id || "gm-lesson", channel: "widget"}), "*"), 2000);
    return () => { window.removeEventListener("message", onMessage); document.removeEventListener("visibilitychange", onHide); clearInterval(hello); flush(true); };
  }, [slug]);

  async function toggle() {
    if (!state) return;
    setBusy(true);
    const complete = !state.completed;
    const r = await (state.signedIn ? setLessonCompleted(slug, complete) : Promise.resolve(deviceComplete(slug, complete))).catch(() => ({ok: false}));
    setProblem(!r.ok);
    if (r.ok) { if (!complete) { saved.current = 100; if (!state.signedIn) setPercent(0); } // undone by hand: leaving the page must not complete it again
      setState({...state, completed: complete, doneCount: state.doneCount + (complete ? 1 : -1)}); }
    setBusy(false);
  }

  const coursePct = state ? Math.round((state.doneCount / state.total) * 100) : 0;
  const shown = state?.completed ? 100 : percent;

  return (
    <div className="gm-lesson-tracker">
      <div className="gm-lt-status">
        <div className="gm-lt-left">
          {state?.completed ? <CheckCircle2 className="gm-lt-done-icon" size={26}/> : <Circle size={26} className="gm-lt-todo-icon"/>}
          <div>
            <strong>{state?.completed ? "Lesson completed" : `Lesson ${index + 1} of ${releasedLessons.length}`}</strong>
            <span>
              {problem ? (state && !state.signedIn && !state.unavailable ? "This browser doesn’t allow saving progress. You can still watch everything." : "We couldn’t reach your account just now. Your saved progress is safe.")
                : !state ? "Loading your progress…"
                : tracking === "youtube" ? (state.completed ? "Nice work — this lesson is done." : "Completes automatically when you finish the video.")
                : "Mark it complete when you’ve watched it."}
            </span>
          </div>
        </div>
        {state && (state.signedIn || !state.unavailable) ? (
          <button type="button" className={`gm-lt-btn ${state.completed ? "is-done" : ""}`} onClick={toggle} disabled={busy}>
            {state.completed ? "Completed ✓" : "Mark as complete"}
          </button>
        ) : null}
      </div>
      <div className="gm-lt-bar" role="progressbar" aria-valuenow={shown} aria-valuemin={0} aria-valuemax={100} aria-label="Lesson progress"><i style={{width: `${shown}%`}}/></div>
      <div className="gm-lt-meta"><span>This lesson: {shown}%</span>{state && !state.unavailable && <span>Course: {state.doneCount}/{state.total} lessons · {coursePct}%</span>}</div>

      <nav className="gm-lt-nav" aria-label="Lesson navigation">
        {prev ? (
          <Link href={`/courses/instagram-growth/${prev.slug}`} className="gm-lt-card">
            <ArrowLeft size={20}/><span><small>Previous lesson</small><b>{prev.title}</b></span>
          </Link>
        ) : <span/>}
        {next ? (
          <Link href={`/courses/instagram-growth/${next.slug}`} className="gm-lt-card gm-lt-next">
            <span><small>Next lesson</small><b>{next.title}</b></span><ArrowRight size={20}/>
          </Link>
        ) : (
          <Link href={state?.signedIn ? "/my-learning" : "/courses#curriculum"} className="gm-lt-card gm-lt-next"><span><small>You reached the last lesson</small><b>{state?.signedIn ? "Back to my dashboard" : "All course topics"}</b></span><LayoutDashboard size={20}/></Link>
        )}
      </nav>
      {lesson && <p className="gm-lt-module">Module {String(lesson.module).padStart(2, "0")} · {state && !state.signedIn && !state.unavailable
        ? <>Progress is kept on this device. <Link href={`/auth?next=/courses/instagram-growth/${slug}`}>Sign in</Link> to keep it on all your devices (optional, free).</>
        : <Link href="/my-learning">Open my dashboard</Link>}</p>}
    </div>
  );
}
