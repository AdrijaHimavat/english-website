import type {Metadata} from "next";
import Link from "next/link";
import {ArrowUpRight, CalendarCheck, Check, Flame, RefreshCw, Sparkles, Smartphone} from "lucide-react";
import {currentUser} from "@/lib/supabase-server";
import {sheetMode} from "@/lib/session-cookie";
import {STUDIO_FREE_BETA, STUDIO_PRICE, studioCheckoutUrl} from "@/lib/gumroad";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Grow Me Studio membership: your daily Instagram plan",
  description: `A personal Instagram plan for every day: what to post, when, your stories and growth tasks, refreshed every 2 weeks. ${STUDIO_FREE_BETA ? "Free during the beta" : `${STUDIO_PRICE.amount} ${STUDIO_PRICE.period}`}.`,
  alternates: {canonical: "/pricing"},
};

const STUDIO_URL = "https://growme-studio.vercel.app";

const included = [
  {icon: CalendarCheck, title: "A plan for every day", text: "What to post, the best time to post it, and which stories to share, built around your page and niche."},
  {icon: RefreshCw, title: "Fresh ideas every 2 weeks", text: "Your plan is rebuilt with new topics, so you never stare at a blank screen."},
  {icon: Sparkles, title: "Scriptwriter and idea generator", text: "Hooks, Reel scripts, captions and carousel outlines whenever you are stuck."},
  {icon: Flame, title: "Daily growth habits", text: "Short engagement tasks that show Instagram you are an active, real account, with streaks to keep you going."},
  {icon: Smartphone, title: "Made for your phone", text: "Open it like an app, tick off tasks, and add each post to your calendar."},
];

const betaFaqs = [
  {q: "Is Studio really free now?", a: "Yes. While Studio is in beta, every feature is open to everyone. We don't ask for a card."},
  {q: "How do I start?", a: "Open the planner, enter your email, and answer 3 short questions about your page. Your first 2-week plan is ready right after."},
  {q: "What happens after the beta?", a: `The planned price is ${STUDIO_PRICE.amount} ${STUDIO_PRICE.period}. You will never be charged automatically: you decide whether to join.`},
  {q: "Do I need a password?", a: "No. Use the same email each time and your plan is there, on your phone and your computer."},
  {q: "Are the course and articles free too?", a: "Yes. Every lesson and article is open to everyone, with no account."},
];

const paidFaqs = [
  {q: "How do I get access after paying?", a: "Pay with the same email as your Grow Me account. Studio unlocks automatically within a minute. Then open the planner and sign in with your Grow Me account."},
  {q: "I paid with a different email. What now?", a: "If you started checkout from this page while signed in, your payment is linked to your account anyway. If access does not appear, write to us from the contact page with your Gumroad receipt and we will switch it on."},
  {q: "How does billing work?", a: `You pay ${STUDIO_PRICE.amount} ${STUDIO_PRICE.period} through Gumroad, a secure checkout used by thousands of creators. It renews automatically until you cancel.`},
  {q: "Can I cancel?", a: "Yes, any time, from the link in your Gumroad receipt or your Gumroad library. You keep Studio until the end of the period you paid for."},
  {q: "Do I still get the free course and articles?", a: "Yes. The Instagram course and every article stay free. Studio is the extra step that turns what you learned into a daily routine."},
];

const faqs = STUDIO_FREE_BETA ? betaFaqs : paidFaqs;
const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"});

export default async function Pricing() {
  const {sb, user} = await currentUser();
  let activeUntil: string | null = null;
  if (user && !sheetMode) {
    const {data} = await sb.from("studio_subscriptions").select("expires_at").eq("user_id", user.id).maybeSingle();
    if (data?.expires_at && new Date(data.expires_at).getTime() > Date.now()) activeUntil = data.expires_at as string;
  }
  const checkout = studioCheckoutUrl(user && !sheetMode ? {id: user.id, email: user.email} : null);

  return (
    <div className="gm-pricing">
      <section className="container gm-pricing-hero">
        <span className="eyebrow">GROW ME STUDIO{STUDIO_FREE_BETA ? " · FREE BETA" : " · MEMBERSHIP"}</span>
        <h1>Know exactly what to post, every day<span className="heading-dot">.</span></h1>
        <p>You have learned the strategy in the free course. Studio turns it into a daily plan for your own page, so you stay consistent without guessing.</p>
      </section>

      <section className="container gm-pricing-grid" aria-label="Membership">
        {STUDIO_FREE_BETA ? <div className="gm-pricing-card">
          <span className="gm-pricing-badge">Free during the beta</span>
          <p className="gm-pricing-price"><b>$0</b> <span>for now</span></p>
          <p className="gm-pricing-sub">Every feature is open. No card needed. Planned price after the beta: {STUDIO_PRICE.amount} {STUDIO_PRICE.period}.</p>
          <a href={STUDIO_URL} className="button gm-pricing-cta" target="_blank" rel="noopener">Open Studio for free <ArrowUpRight size={18}/></a>
          <ol className="gm-pricing-steps">
            <li><b>1</b>Enter your email, no password</li>
            <li><b>2</b>Answer 3 short questions about your page</li>
            <li><b>3</b>Get your plan for the next 2 weeks</li>
          </ol>
        </div> : <div className="gm-pricing-card">
          <span className="gm-pricing-badge">Studio membership</span>
          <p className="gm-pricing-price"><b>{STUDIO_PRICE.amount}</b> <span>/ month</span></p>
          <p className="gm-pricing-sub">Billed monthly. Cancel any time.</p>

          {activeUntil ? (
            <div className="gm-pricing-active" role="status">
              <Check size={18}/> Your Studio access is active until {fmt(activeUntil)}.
              <a href={STUDIO_URL} className="button gm-pricing-cta" target="_blank" rel="noopener">Open the planner <ArrowUpRight size={18}/></a>
            </div>
          ) : user ? (
            <>
              <a href={checkout} className="button gm-pricing-cta" rel="noopener">Join Studio <ArrowUpRight size={18}/></a>
              <p className="gm-pricing-note">Secure checkout on Gumroad. Studio unlocks for <strong>{user.email}</strong> as soon as you pay.</p>
            </>
          ) : (
            <>
              <Link href="/auth?mode=signup&next=/pricing" className="button gm-pricing-cta">Create a free account to join <ArrowUpRight size={18}/></Link>
              <p className="gm-pricing-note">Already have an account? <Link href="/auth?next=/pricing">Sign in</Link> first so your membership is linked to it.</p>
            </>
          )}

          <ol className="gm-pricing-steps">
            <li><b>1</b>{user ? "You are signed in" : "Create your free Grow Me account"}</li>
            <li><b>2</b>Pay securely on Gumroad</li>
            <li><b>3</b>Open the planner and get your first plan</li>
          </ol>
        </div>}

        <ul className="gm-pricing-included">
          {included.map(({icon: Icon, title, text}) => (
            <li key={title}>
              <span className="gm-pricing-icon"><Icon size={20}/></span>
              <div><strong>{title}</strong><span>{text}</span></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="container gm-pricing-faq" aria-labelledby="faq-heading">
        <h2 id="faq-heading">Questions</h2>
        {faqs.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
        <p className="gm-pricing-help">Something else? <Link href="/contact">Contact us</Link>.</p>
      </section>
    </div>
  );
}
