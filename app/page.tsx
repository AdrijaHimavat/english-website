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
import {PlayCircle} from "lucide-react";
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

export default function Home() {
  return (
    <>
      <JsonLd data={homeSchema} />
      <FloatingCourseCTA />
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span /> THE MAIN COURSE · GROW ME ACADEMY
            </div>
            <h1>
              Instagram Growth.
              <br />
              <em>From Zero, Step by Step.</em>
            </h1>
            <p>
              Our complete Instagram growth course starts here. Explore the full
              curriculum, learn the strategy step by step, and watch available
              video lessons for free.
            </p>
            <div className="hero-buttons">
              <Link href="/courses" className="button gm-hero-course-cta">
                EXPLORE THE FULL INSTAGRAM COURSE <ArrowUpRight size={22} />
              </Link>
              <Link href="/articles" className="text-button">
                Quick Tips & Free Articles <ArrowRight size={16} />
              </Link>
            </div>
            <div className="hero-promise">
              <span>
                <Check size={14} /> Free introduction · No payment
              </span>
              <span>
                <Check size={14} /> Register free for more lessons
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
        <PlannerPromo />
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
