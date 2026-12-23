import Link from "next/link";
import {redirect} from "next/navigation";
import {Check} from "lucide-react";
import {currentUser, supabaseUser} from "@/lib/supabase-server";
import {sheetMode} from "@/lib/session-cookie";
import {safeNext} from "@/lib/next-path";
import {releasedLessons} from "@/lib/released-lessons";
import {AuthForm} from "./auth-form";
import {EmailForm} from "./email-form";

export const metadata = {title: "Student Account", robots: {index: false}};

export default async function Auth({searchParams}: {searchParams: Promise<{error?: string; mode?: string; next?: string; team?: string}>}) {
  const q = await searchParams;
  const signup = q.mode === "signup";
  const next = safeNext(q.next);
  const {user, down} = await (q.team ? supabaseUser() : currentUser());
  const byEmail = sheetMode && !q.team;
  if (user) redirect(next || "/my-learning");
  const suffix = next ? "next=" + encodeURIComponent(next) : "";
  return (
    <div className="container gm-auth">
      <section className="gm-auth-side">
        <span className="eyebrow">GROW ME STUDENT ACCOUNT</span>
        <h1>{signup ? <>Start learning <em>for free.</em></> : <>Welcome <em>back.</em></>}</h1>
        <p>{signup ? "One free account opens the whole Instagram course and keeps your place in every lesson." : "Sign in and continue right where you stopped."}</p>
        <ul>
          <li><Check size={17}/> {releasedLessons.length} lessons, step by step</li>
          <li><Check size={17}/> Your progress saved on every device</li>
          <li><Check size={17}/> No payment needed for the course</li>
        </ul>
      </section>
      <section className="gm-auth-card">
        {!byEmail && !q.team && <nav className="gm-auth-tabs" aria-label="Account">
          <Link href={"/auth" + (suffix && "?" + suffix)} aria-current={!signup ? "page" : undefined}>Sign in</Link>
          <Link href={"/auth?mode=signup" + (suffix && "&" + suffix)} aria-current={signup ? "page" : undefined}>Create account</Link>
        </nav>}
        {next?.startsWith("/courses/") && <p className="gm-auth-hint">{byEmail ? "Join for free or sign in" : signup ? "Register for free" : "Sign in"} to watch this lesson.</p>}
        {next === "/pricing" && <p className="gm-auth-hint">Your Studio membership will be linked to this account.</p>}
        {down && <p role="alert" className="gm-auth-alert">We can&apos;t reach the server right now. If you are already signed in, your account and progress are safe. Please try again later.</p>}
        {q.error === "callback" && <p role="alert" className="gm-auth-alert">That link has expired or was already used. Please sign in.</p>}
        {byEmail ? <EmailForm next={next}/> : <AuthForm key={signup ? "signup" : "login"} signup={signup && !q.team} next={next}/>}
      </section>
    </div>
  );
}
