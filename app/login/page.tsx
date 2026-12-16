"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    const body = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(body.error || "Try again.");
      return;
    }
    const next = params.get("next");
    const dest = next && next.startsWith("/") ? next : body.role === "admin" ? "/admin" : "/portal";
    router.push(dest);
    router.refresh();
  }

  return (
    <section className="login">
      <div>
        <p className="kicker">Client portal</p>
        <h1>Enter.</h1>
      </div>
      <div className="panel">
        <form className="form" onSubmit={onSubmit}>
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          {error ? <p className="error">{error}</p> : null}
          <button className="btn" type="submit" disabled={pending}>{pending ? "Checking" : "Continue"}</button>
        </form>
        <details className="preview-logins">
          <summary>Preview logins</summary>
          <p>Owner · owner@aimautomation.demo · AimOwner-2026</p>
          <p>Client · jordan@northline.example · Northline-2026</p>
          <p>Another client, to see the wall between accounts · avery@lumen.example · Lumen-2026</p>
        </details>
      </div>
    </section>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<section className="login"><h1>Enter.</h1></section>}>
      <LoginForm />
    </Suspense>
  );
}
