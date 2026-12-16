"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { money } from "@/lib/money";

export function Ticker() {
  const path = usePathname();
  const [amount, setAmount] = useState(0);
  const [ready, setReady] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const quiet = path.startsWith("/portal") || path.startsWith("/admin") || path.startsWith("/login");

  useEffect(() => {
    if (quiet) return;
    let rate = 0;
    let start = Date.now();
    const existing = window.sessionStorage.getItem("aim-visit-start");
    if (existing) start = Number(existing);
    else window.sessionStorage.setItem("aim-visit-start", String(start));
    let show = window.sessionStorage.getItem("aim-powered") === "1";
    setReady(show);
    const onPower = () => {
      show = true;
      setReady(true);
    };
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("aim-powered", onPower);
    fetch("/api/savings")
      .then((response) => response.json())
      .then((body) => {
        rate = Number(body.perSecond) || 0;
      })
      .catch(() => undefined);
    const id = window.setInterval(() => {
      if (!show) return;
      setAmount(Math.max(0, ((Date.now() - start) / 1000) * rate));
    }, 120);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("aim-powered", onPower);
      window.clearInterval(id);
    };
  }, [quiet]);

  if (quiet || !ready || !pastHero) return null;
  return <div className="ticker">{money(amount, 2)} saved while you&apos;ve been here</div>;
}
