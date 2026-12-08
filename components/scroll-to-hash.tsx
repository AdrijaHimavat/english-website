"use client";
import {useEffect} from "react";

/** Scrolls to the #section in the address after the page loads (e.g. /courses#intro from the homepage card). */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    // Next.js resets the scroll position right after navigating, so wait a moment, then try again once more.
    const go = () => document.getElementById(id)?.scrollIntoView({block: "start"});
    const timers = [250, 700].map((ms) => window.setTimeout(go, ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);
  return null;
}
