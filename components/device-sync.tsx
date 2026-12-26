"use client";
import {useEffect, useState} from "react";
import {useRouter} from "next/navigation";
import {deviceProgress, moveToAccount} from "@/lib/device-progress";

/** On the dashboard: adds the lessons watched before signing in. */
export function DeviceSync() {
  const router = useRouter();
  const [count, setCount] = useState(0);
  useEffect(() => {
    const n = Object.keys(deviceProgress()).length;
    if (!n) return;
    setCount(n);
    moveToAccount().then((moved) => { setCount(0); if (moved) router.refresh(); });
  }, [router]);
  return count ? <p role="status" className="gm-dash-note">Adding {count} {count === 1 ? "lesson" : "lessons"} you watched before signing in…</p> : null;
}
