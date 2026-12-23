import { JsonLd } from "@/components/json-ld";
import { organization, siteUrl } from "@/lib/seo";
import {FloatingCourseCTA} from "@/components/floating-course-cta";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Search,
  Sprout,
  Check,
} from "lucide-react";
import { Newsletter } from "@/components/newsletter";
import { PlannerPromo } from "@/components/planner-promo";
import { ArticleCard } from "@/components/article-card";
import { articles } from "@/lib/articles";
import { releasedLessons } from "@/lib/released-lessons";
import { instagramModules } from "@/lib/instagram-modules";
export const metadata: Metadata = { alternates: { canonical: "/" } };
const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    organization,
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Grow Me",
      url: siteUrl,
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteUrl}/articles?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

const PATH = [
  { title: "Set up and protect", text: "Menus, settings and security, so your page starts on solid ground." },
  { title: "Understand the algorithm", text: "How Instagram reads your page and decides who sees it." },
  { title: "Build your profile", text: "Username, bio, highlights and covers that explain you in seconds." },
  { title: "Create and grow", text: "Posts, Reels and Stories that bring the right people back." },
];
const LATEST = [...articles].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

export default function Home() {
  return (
    <>
      <JsonLd data={homeSchema} />
      <FloatingCourseCTA />
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span /> FREE INSTAGRAM COURSE
            </div>
            <h1>
              Instagram Growth.
              <br />
              <em>From Zero, Step by Step.</em>
            </h1>
            <p>
              {releasedLessons.length} short video lessons that take you from an empty page to
              an audience that cares. Watch in order, at your own pace, for free.
            </p>
            <div className="hero-buttons">
              <Link href="/courses" className="button gm-hero-course-cta">
                Start the free course <ArrowUpRight size={20} />
              </Link>
              <Link href="/articles" className="text-button">
                Read free articles <ArrowRight size={16} />
              </Link>
            </div>
            <div className="hero-promise">
              <span>
                <Check size={14} /> No payment needed
              </span>
              <span>
                <Check size={14} /> Your progress is saved
              </span>
            </div>
          </div>
          <Link href="/courses#intro" className="gm-intro-feature gm-course-card" aria-label="See the Instagram course details and watch the introduction">
            <div className="gm-intro-feature-top"><span className="gm-live-dot"/> THE INSTAGRAM COURSE <span>FREE</span></div>
            <div className="gm-course-card-body">
              <span className="gm-course-card-icon"><BookOpen size={26}/></span>
              <strong>Everything you need to grow on Instagram, in one clear path.</strong>
              <ul>
                <li><Check size={15}/> Set up and protect your account the right way</li>
                <li><Check size={15}/> Understand how the algorithm really works</li>
                <li><Check size={15}/> Plan content, Reels and Stories that get seen</li>
                <li><Check size={15}/> Grow your first real, engaged followers</li>
              </ul>
            </div>
            <div className="gm-intro-feature-bottom">
              <div><span className="eyebrow">START HERE · INTRODUCTION</span><strong>See the course details and watch the intro video.</strong></div>
              <span className="gm-intro-course-link">View Course <ArrowUpRight size={18}/></span>
            </div>
          </Link>
        </div>
      </section>
      <div className="promise-strip">
        <div className="container">
          <span>
            <BookOpen size={16} /> Real lessons. Useful takeaways.
          </span>
          <span>
            <Sprout size={17} /> Grow at your own pace.
          </span>
          <span>
            <Check size={17} /> Less noise. More know-how.
          </span>
          <span className="strip-signature">Learn. Create. Grow.</span>
        </div>
      </div>
      <div className="container home-content">
        <section className="gm-home-section" aria-labelledby="home-topics">
          <div className="gm-home-head">
            <div><span className="eyebrow">INSIDE THE COURSE</span><h2 id="home-topics">A clear path, one topic at a time.</h2></div>
            <Link href="/courses#curriculum" className="text-button">See all {instagramModules.length} topics <ArrowRight size={16} /></Link>
          </div>
          <ol className="gm-path">
            {PATH.map((p, i) => (
              <li key={p.title}><b>{i + 1}</b><strong>{p.title}</strong><span>{p.text}</span></li>
            ))}
          </ol>
        </section>
        <PlannerPromo />
        <section className="gm-home-section" aria-labelledby="home-articles">
          <div className="gm-home-head">
            <div><span className="eyebrow">FREE ARTICLES</span><h2 id="home-articles">Quick reads for today.</h2></div>
            <Link href="/articles" className="text-button">All {articles.length} articles <ArrowRight size={16} /></Link>
          </div>
          <div className="article-grid library-grid">{LATEST.map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
        </section>
        <section className="mission-strip">
          <span className="mission-icon">
            <Sprout size={32} strokeWidth={1.3} />
          </span>
          <div>
            <h2>You don’t need to know it all to get started.</h2>
            <p>
              Just a little curiosity, a useful idea, and the space to grow.
            </p>
          </div>
          <Link href="/about" className="text-button">
            Our kind of growth <ArrowUpRight size={17} />
          </Link>
        </section>
        <Newsletter />
      </div>
    </>
  );
}
