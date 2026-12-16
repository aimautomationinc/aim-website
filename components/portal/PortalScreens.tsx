"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { money } from "@/lib/money";
import type { Client, Invoice } from "@/lib/types";

type Payload = { client: Client; stripe: boolean; viewer: "admin" | "client" };

export function usePortal(clientId?: string) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();
  useEffect(() => {
    const query = clientId ? `?client=${encodeURIComponent(clientId)}` : "";
    fetch(`/api/portal${query}`)
      .then(async (response) => {
        if (response.status === 401) {
          router.push("/login?next=/portal");
          return null;
        }
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Could not open the portal.");
        return body as Payload;
      })
      .then((body) => { if (body) setData(body); })
      .catch((reason: Error) => setError(reason.message));
  }, [clientId, router]);
  return { data, error };
}

function totals(client: Client) {
  const cost = client.projects.reduce((sum, project) => sum + project.cost, 0);
  const savings = client.projects.reduce((sum, project) => sum + project.savings, 0);
  const hours = client.projects.reduce((sum, project) => sum + project.hoursReturned, 0);
  return { cost, savings, hours, upside: savings - cost };
}

export function PortalHome() {
  const params = useSearchParams();
  const { data, error } = usePortal(params.get("client") || undefined);
  if (error) return <section className="portal"><p className="error">{error}</p></section>;
  if (!data) return <section className="portal"><p className="note">Opening your portal.</p></section>;
  const { client } = data;
  const figure = totals(client);
  return (
    <section className="portal">
      <p className="kicker">{client.company}</p>
      <h1 className="lede">Hello, {client.contact.split(" ")[0]}.</h1>
      <div className="stat-row">
        <article className="stat"><span>Saved</span><b>{money(figure.savings)}</b></article>
        <article className="stat"><span>Cost to build</span><b>{money(figure.cost)}</b></article>
        <article className="stat"><span>Upside</span><b>{money(figure.upside)}</b></article>
      </div>
      <p className="sub">{figure.hours.toLocaleString("en-US")} hours returned. Monthly care is {money(client.monthlyFee)}. The running savings on this account are about {money(client.annualRunRate)} a year.</p>
      <div className="row-actions">
        <Link className="btn" href="/portal/billing">Payments</Link>
      </div>
      <div className="card-grid">
        {client.projects.map((project) => (
          <article key={project.id} className="project">
            <span className="status">{project.status}</span>
            <h2 style={{ fontSize: "1.8rem" }}>{project.name}</h2>
            <p>{project.summary}</p>
            <p className="note">{project.started}{project.delivered ? ` → ${project.delivered}` : ""}</p>
            <p>Built for {money(project.cost)}. Saved {money(project.savings)}.</p>
            <p className="note">{project.hoursReturned} hours back.</p>
            <div className="row-actions">
              {project.links.map((link) => (
                <a key={link.href} className="btn-ghost" href={link.href}>{link.label}</a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function BillingScreen() {
  const { data, error } = usePortal();
  const [message, setMessage] = useState("");
  if (error) return <section className="portal"><p className="error">{error}</p></section>;
  if (!data) return <section className="portal"><p className="note">Opening billing.</p></section>;
  const { client, stripe } = data;
  const paid = client.invoices.filter((invoice) => invoice.status === "Paid");
  const open = client.invoices.filter((invoice) => invoice.status !== "Paid");

  async function subscription() {
    setMessage("");
    const response = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subscription: true, clientId: client.id }),
    });
    const body = await response.json();
    if (body.url) {
      window.location.href = body.url;
      return;
    }
    setMessage(stripe ? body.error : "Monthly checkout starts when Stripe test keys are added. Invoices below can be previewed now.");
  }

  async function portal() {
    const response = await fetch("/api/stripe/portal", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clientId: client.id }),
    });
    const body = await response.json();
    if (body.url) window.location.href = body.url;
    else setMessage(body.error === "stripe_unconfigured" ? "The Stripe customer portal opens after test keys are added." : body.error);
  }

  return (
    <section className="portal">
      <p className="kicker">Payments</p>
      <h1 className="lede">{money(client.monthlyFee)} a month.</h1>
      <p className="sub">{stripe ? "Cards are charged in Stripe test mode." : "Stripe test mode is ready in the code. Add the test keys and this button opens Stripe Checkout."}</p>
      <div className="row-actions">
        <button className="btn" type="button" onClick={subscription}>Pay monthly</button>
        <button className="btn-ghost" type="button" onClick={portal}>Manage billing</button>
        <Link className="btn-ghost" href="/portal">Projects</Link>
      </div>
      {message ? <p className="note">{message}</p> : null}
      <h2>Open</h2>
      <div className="card-grid">
        {open.length === 0 ? <p className="note">Nothing due.</p> : open.map((invoice) => (
          <InvoiceCard key={invoice.id} invoice={invoice} />
        ))}
      </div>
      <h2>History</h2>
      <div className="card-grid">
        {paid.map((invoice) => (
          <InvoiceCard key={invoice.id} invoice={invoice} />
        ))}
      </div>
    </section>
  );
}

function InvoiceCard({ invoice }: { invoice: Invoice }) {
  return (
    <article className="invoice">
      <span className="status">{invoice.status}</span>
      <h3 style={{ fontSize: "1.4rem" }}>{invoice.label}</h3>
      <p className="money-lg">{money(invoice.amount)}</p>
      <p className="note">Issued {invoice.issued}{invoice.paidAt ? ` · Paid ${invoice.paidAt}` : ""} · {invoice.kind === "subscription" ? "Monthly" : "One-off"}</p>
      {invoice.status === "Due" ? <Link className="btn" href={`/portal/pay/${invoice.id}`}>Pay</Link> : null}
    </article>
  );
}

export function PayScreen({ invoiceId }: { invoiceId: string }) {
  const { data, error } = usePortal();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [paid, setPaid] = useState(false);
  if (error) return <section className="pay-screen"><p className="error">{error}</p></section>;
  if (!data) return <section className="pay-screen"><p className="note">Opening the payment.</p></section>;
  const invoice = data.client.invoices.find((item) => item.id === invoiceId);
  if (!invoice) return <section className="pay-screen"><p className="error">No such invoice on this account.</p></section>;

  async function pay() {
    setPending(true);
    setMessage("");
    const checkout = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invoiceId, clientId: data!.client.id }),
    });
    const body = await checkout.json();
    if (body.url) {
      window.location.href = body.url;
      return;
    }
    if (body.error === "stripe_unconfigured") {
      const demo = await fetch("/api/billing/demo-pay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ invoiceId, clientId: data!.client.id }),
      });
      const demoBody = await demo.json();
      setPending(false);
      if (!demo.ok) {
        setMessage(demoBody.error || "Payment could not be recorded.");
        return;
      }
      setPaid(true);
      return;
    }
    setPending(false);
    setMessage(body.error || "Checkout could not start.");
  }

  if (paid || invoice.status === "Paid") {
    return (
      <section className="pay-screen">
        <p className="kicker">{data.client.company}</p>
        <h1 className="lede">Paid.</h1>
        <p className="sub">{invoice.label} · {money(invoice.amount)}</p>
        <Link className="btn" href="/portal/billing">Back to payments</Link>
      </section>
    );
  }

  return (
    <section className="pay-screen">
      <p className="kicker">{data.client.company}</p>
      <h1 style={{ fontSize: "clamp(2rem, 6vw, 3.2rem)" }}>{invoice.label}</h1>
      <p className="pay-amount">{money(invoice.amount)}</p>
      <div className="card-faux">
        <span className="kicker">{data.stripe ? "Stripe test mode" : "Preview payment"}</span>
        <p>{data.stripe ? "You will continue to Stripe Checkout. Use card 4242 4242 4242 4242." : "No card is charged. This records the invoice as paid so the portal can be reviewed. Real charges start when the Stripe test keys are added."}</p>
        <strong>Test card 4242</strong>
      </div>
      {message ? <p className="error">{message}</p> : null}
      <button className="btn" type="button" onClick={pay} disabled={pending}>{pending ? "Opening" : `Pay ${money(invoice.amount)}`}</button>
      <Link href="/portal/billing">Not now</Link>
    </section>
  );
}
