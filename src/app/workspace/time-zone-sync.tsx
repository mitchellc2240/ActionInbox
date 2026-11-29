"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const cookieName = "actioninbox_tz";

/** Saves the browser's time zone so server-rendered dates ("today", Overdue) match the user's clock. */
export function TimeZoneSync() {
  const router = useRouter();
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return;
    const current = document.cookie.split("; ").find((item) => item.startsWith(`${cookieName}=`))?.split("=")[1];
    if (current && decodeURIComponent(current) === zone) return;
    document.cookie = `${cookieName}=${encodeURIComponent(zone)}; path=/; max-age=31536000; samesite=lax; secure`;
    router.refresh();
  }, [router]);
  return null;
}
