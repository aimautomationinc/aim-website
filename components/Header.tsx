"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Magnetic } from "./Magnetic";
import { useSound } from "./Sound";

type Session = { role: "admin" | "client"; email: string; clientId: string | null } | null;

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [session, setSession] = useState<Session>(null);
  const path = usePathname();
  const router = useRouter();
  const sound = useSound();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    fetch("/api/session")
      .then((response) => response.json())
      .then((body) => setSession(body.session))
      .catch(() => setSession(null));
  }, [path]);

  function skip() {
    window.dispatchEvent(new Event("aim-skip"));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    router.push("/");
    router.refresh();
  }

  const portalHref = session?.role === "admin" ? "/admin" : session ? "/portal" : "/login";
  const portalLabel = session?.role === "admin" ? "Admin" : session ? "Portal" : "Client login";

  return (
    <header className={`header ${scrolled ? "scrolled" : ""}`}>
      <Link href="/" className="brand" aria-label="Aim Automation, home" onClick={skip}>
        <img className="logo-day" src="/assets/logo.svg" alt="" />
        <img className="logo-night" src="/assets/logo-white.svg" alt="" />
      </Link>
      <nav className="nav nav-desktop" aria-label="Primary">
        <Link href="/#work" onClick={skip}>Work</Link>
        <Link href="/#playground" onClick={skip}>Play</Link>
        <button className="sound-btn" type="button" onClick={sound.toggle} aria-pressed={sound.enabled}>
          Sound {sound.enabled ? "on" : "off"}
        </button>
        {session ? (
          <button className="text-btn" type="button" onClick={logout}>Sign out</button>
        ) : null}
        <Link href={portalHref}>{portalLabel}</Link>
        <Magnetic>
          <Link className="btn" href="/contact">Book a call</Link>
        </Magnetic>
      </nav>
      <button className="menu-toggle" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((value) => !value)}>
        {open ? "Close" : "Menu"}
      </button>
      {open ? (
        <div className="menu" id="menu" data-interactive="true">
          <Link href="/#work" onClick={skip}>Work</Link>
          <Link href="/#playground" onClick={skip}>Play</Link>
          <Link href="/contact">Book a call</Link>
          <Link href={portalHref}>{portalLabel}</Link>
          <button type="button" onClick={sound.toggle}>Sound {sound.enabled ? "on" : "off"}</button>
          {session ? <button type="button" onClick={logout}>Sign out</button> : null}
        </div>
      ) : null}
    </header>
  );
}
