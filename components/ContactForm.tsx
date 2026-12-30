"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { money } from "@/lib/money";

export function ContactForm() {
  const params = useSearchParams();
  const topic = params.get("topic") || "";
  const note = params.get("note") || "";
  const team = params.get("team");
  const hours = params.get("hours");
  const savings = params.get("savings");
  const prefill = useMemo(() => {
    const lines = [note, team && hours && savings ? `${team} people, ${hours} hours a week, about ${money(Number(savings))} a year.` : ""].filter(Boolean);
    return lines.join("\n\n");
  }, [note, team, hours, savings]);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        company: form.get("company"),
        message: form.get("message"),
        topic,
        companyWebsite: form.get("companyWebsite"),
      }),
    });
    setPending(false);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error || "Try again, or just write to Josh.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return <p className="lede" style={{ fontSize: "clamp(2rem, 5vw, 3.4rem)" }}>Received. Josh will write back.</p>;
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label>Name<input name="name" required autoComplete="name" /></label>
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Company<input name="company" autoComplete="organization" /></label>
      <label>What the operation needs<textarea name="message" required defaultValue={prefill} /></label>
      <label className="honeypot">Website<input name="companyWebsite" tabIndex={-1} autoComplete="off" /></label>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending" : "Send"}</button>
      <p className="note">Or call <a href="tel:+18456422224">(845) 642-2224</a> · <a href="mailto:Josh@aimautomationinc.com">Josh@aimautomationinc.com</a></p>
    </form>
  );
}
