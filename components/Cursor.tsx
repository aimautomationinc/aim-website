"use client";

import { useEffect, useRef } from "react";

export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    let armed = false;
    const arm = () => {
      if (armed) return;
      armed = true;
      document.documentElement.classList.add("has-cursor");
      if (ref.current) ref.current.style.opacity = "1";
    };
    window.addEventListener("pointermove", arm, { once: true });
    const node = ref.current;
    if (!node) return;
    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const pos = { ...target };
    let hot = false;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;
      const el = event.target as HTMLElement | null;
      const next = Boolean(el?.closest("a, button"));
      if (next !== hot) {
        hot = next;
        node.classList.toggle("hot", hot);
      }
      if (el?.closest("input, textarea")) node.style.opacity = "0";
      else node.style.opacity = "1";
    };
    const loop = () => {
      pos.x += (target.x - pos.x) * 0.18;
      pos.y += (target.y - pos.y) * 0.18;
      node.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
      frame = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove);
    frame = requestAnimationFrame(loop);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", arm);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ref} className="cursor" style={{ opacity: 0 }} aria-hidden="true" />;
}
