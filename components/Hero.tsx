"use client";

import { useEffect, useRef, useState } from "react";
import { Machine } from "./Machine";
import { Odometer } from "./Odometer";
import { useSound } from "./Sound";
import { money } from "@/lib/money";
import type { PublicSnapshot } from "@/lib/types";

function seg(p: number, a: number, b: number) {
  return Math.min(1, Math.max(0, (p - a) / (b - a)));
}

function caption(p: number) {
  if (p < 0.12) return "Scroll. The page stays. The work assembles.";
  if (p < 0.3) return "Custom software. The body of the thing.";
  if (p < 0.5) return "Apps. The part people touch.";
  if (p < 0.7) return "Websites. The part the world sees.";
  if (p < 0.86) return "Automations. The part that does not sleep.";
  return "Then it runs.";
}

function visitStart() {
  const key = "aim-visit-start";
  const existing = window.sessionStorage.getItem(key);
  if (existing) return Number(existing);
  const now = Date.now();
  window.sessionStorage.setItem(key, String(now));
  return now;
}

export function Hero({ savings }: { savings: PublicSnapshot["savings"] }) {
  const [p, setP] = useState(0);
  const [coarse, setCoarse] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const target = useRef(0);
  const visual = useRef(0);
  const powered = useRef(false);
  const sound = useSound();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    const params = new URLSearchParams(window.location.search);
    const at = params.get("at");
    if (reduced || at === "1") {
      target.current = 1;
      visual.current = 1;
      setP(1);
    } else if (at != null && !Number.isNaN(Number(at))) {
      const next = Math.min(1, Math.max(0, Number(at)));
      target.current = next;
      visual.current = next;
      setP(next);
    }
    visitStart();

    const interactive = (event: Event) => (event.target as HTMLElement | null)?.closest("a, button, input, textarea, select, [data-interactive]");

    const onWheel = (event: WheelEvent) => {
      if (reduced || event.ctrlKey || interactive(event)) return;
      const pixels = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * window.innerHeight : event.deltaY;
      const atTop = window.scrollY <= 1;
      const current = target.current;
      const down = pixels > 0;
      const lock = atTop && ((down && current < 1) || (!down && current > 0));
      if (!lock) return;
      event.preventDefault();
      target.current = Math.min(1, Math.max(0, current + pixels * 0.00072));
    };

    let touching = false;
    let lastY = 0;
    const onStart = (event: TouchEvent) => {
      if (reduced || event.touches.length !== 1 || interactive(event)) {
        touching = false;
        return;
      }
      touching = true;
      lastY = event.touches[0]?.clientY ?? 0;
    };
    const onMove = (event: TouchEvent) => {
      if (!touching) return;
      const y = event.touches[0]?.clientY ?? lastY;
      const dy = lastY - y;
      lastY = y;
      const atTop = window.scrollY <= 1;
      const current = target.current;
      const down = dy > 0;
      const lock = atTop && ((down && current < 1) || (!down && current > 0));
      if (!lock) return;
      event.preventDefault();
      target.current = Math.min(1, Math.max(0, current + dy * 0.0012));
    };

    const onKey = (event: KeyboardEvent) => {
      if (reduced || interactive(event) || window.scrollY > 1) return;
      if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
        if (target.current >= 1) return;
        event.preventDefault();
        target.current = Math.min(1, target.current + 0.08);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        target.current = Math.max(0, target.current - 0.08);
      } else if (event.key === "Escape") {
        target.current = 1;
      }
    };

    const skip = () => {
      target.current = 1;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", () => { touching = false; });
    window.addEventListener("keydown", onKey);
    window.addEventListener("aim-skip", skip);

    let frame = 0;
    const tick = () => {
      const next = visual.current + (target.current - visual.current) * (reduced ? 1 : 0.12);
      visual.current = Math.abs(target.current - next) < 0.0005 ? target.current : next;
      setP(visual.current);
      if (visual.current > 0.98 && !powered.current) {
        powered.current = true;
        window.sessionStorage.setItem("aim-powered", "1");
        window.dispatchEvent(new Event("aim-powered"));
        sound.play("power");
      }
      if (visual.current < 0.9) powered.current = false;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const started = visitStart();
    const clock = window.setInterval(() => setElapsed(Math.max(0, (Date.now() - started) / 1000)), 120);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("aim-skip", skip);
      cancelAnimationFrame(frame);
      window.clearInterval(clock);
    };
  }, [sound]);

  const reveal = seg(p, 0.84, 1);
  const shown = savings.total * reveal + (p > 0.98 ? savings.perSecond * elapsed : 0);
  const titleOpacity = 1 - seg(p, 0.04, 0.2);
  const endOpacity = seg(p, 0.8, 0.96);

  return (
    <section className="hero" aria-label="Aim the work">
      <div className="hero-top">
        <p className="kicker"><span className="full">Aim Automation Inc. · Monsey, New York</span><span className="short">Aim · Monsey</span></p>
        <button className="text-btn" type="button" onClick={() => { target.current = 1; }}>Skip</button>
      </div>
      <div className="hero-copy">
        <h1 className="hero-title" style={{ opacity: titleOpacity }}>
          Aim the<br />work.
        </h1>
        <div className="hero-end" style={{ opacity: endOpacity, pointerEvents: endOpacity > 0.4 ? "auto" : "none" }}>
          <p className="kicker">Saved for clients</p>
          <p className="hero-number">
            <span className="dollar">$</span>
            <Odometer value={shown} />
          </p>
          <p className="live-line">{money(Math.max(0, savings.perSecond * elapsed), 2)} saved while you&apos;ve been here</p>
        </div>
      </div>
      <div className="hero-stage">
        <Machine p={p} />
      </div>
      <div className="hero-foot">
        <p>{caption(p)}</p>
        <p className="hint">{p > 0.98 ? "Continue" : coarse ? "Swipe" : "Scroll"}</p>
      </div>
      <div className="track" aria-hidden="true"><span style={{ width: `${p * 100}%` }} /></div>
    </section>
  );
}

