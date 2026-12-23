import type { Metadata } from "next";
import { Header } from "@/components/header";
import {currentUser,memberName} from "@/lib/supabase-server";
import { Footer } from "@/components/footer";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://growme.blog";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Grow Me — Learn. Create. Grow.",
    template: "%s | Grow Me",
  },
  description:
    "Free, practical guides to content creation, AI, social media, and building your online presence. Learn something useful. Grow at your own pace.",
  openGraph: {
    type: "website",
    siteName: "Grow Me",
    locale: "en_US",
    images: [
      {
        url: "/social-card.png",
        width: 1200,
        height: 630,
        alt: "Grow Me — Learn. Create. Grow.",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const {user}=await currentUser();
  const studentName=memberName(user);
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header studentName={studentName} />
        <main id="main">{children}</main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
