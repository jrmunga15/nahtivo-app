"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVERY_MS = 4_000;
const TIMES = 45;

// Asks the server again for a few minutes, until Wompi's notice arrives and
// the page changes by itself.
export default function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let left = TIMES;
    const timer = setInterval(() => {
      if (document.hidden) return;
      router.refresh();
      if (--left === 0) clearInterval(timer);
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
