"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Turn = { role: "aim" | "you"; content: string };

export function Assistant() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [options, setOptions] = useState<string[] | null>(null);
  const [booking, setBooking] = useState<{ topic: string; summary: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const quiet = path.startsWith("/portal") || path.startsWith("/admin") || path.startsWith("/login");

  async function ask(choice: string) {
    const history = turns.map((turn) => ({ role: turn.role === "aim" ? "assistant" : "user", content: turn.content }));
    setTurns((current) => choice === "start" ? current : [...current, { role: "you", content: choice }]);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ choice, history }),
      });
      const body = await response.json();
      setTurns((current) => [...current, { role: "aim", content: body.message }]);
      setOptions(body.options || null);
      setBooking(body.booking || null);
    } finally {
      setBusy(false);
    }
  }

  if (quiet) return null;

  return (
    <>
      <button className="btn assist-toggle" type="button" onClick={() => { setOpen((value) => !value); if (!open && turns.length === 0) void ask("start"); }}>
        {open ? "Close" : "Talk to Aim"}
      </button>
      {open ? (
        <div className="assist" data-interactive="true" role="dialog" aria-label="Talk to Aim">
          <p className="kicker">Talk to Aim</p>
          {turns.map((turn, index) => (
            <p key={index} className={turn.role === "you" ? "bubble" : ""}>{turn.content}</p>
          ))}
          {busy ? <p className="note">One moment.</p> : null}
          <div className="assist-options">
            {(options || []).map((option) => (
              <button key={option} className="btn-ghost" type="button" onClick={() => ask(option)}>{option}</button>
            ))}
          </div>
          {booking ? (
            <p>
              <Link className="btn" href={`/contact?topic=${encodeURIComponent(booking.topic)}&note=${encodeURIComponent(booking.summary)}`}>Book a call</Link>
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
