"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { money } from "@/lib/money";
import type { Client, Invoice, Lead, Project, Settings } from "@/lib/types";

type AdminPayload = {
  settings: Settings;
  clients: Client[];
  leads: Lead[];
  revenue: { collected: number; due: number; mrr: number; savings: { total: number; baseline: number; fromClients: number } };
};

function useAdmin() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();
  async function reload() {
    const response = await fetch("/api/admin");
    if (response.status === 401) {
      router.push("/login?next=/admin");
      return;
    }
    const body = await response.json();
    if (!response.ok) {
      setError(body.error || "Could not open admin.");
      return;
    }
    setData(body);
  }
  useEffect(() => { void reload(); }, []);
  return { data, error, reload, setData };
}

export function AdminHome() {
  const { data, error, reload } = useAdmin();
  const [baseline, setBaseline] = useState("");
  const [rate, setRate] = useState("");
  const [invite, setInvite] = useState<{ email: string; password: string } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!data) return;
    setBaseline(String(data.settings.savingsBaseline));
    setRate(String(data.settings.hourlyRate));
  }, [data]);

  if (error) return <section className="admin"><p className="error">{error}</p></section>;
  if (!data) return <section className="admin"><p className="note">Opening the books.</p></section>;

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ savingsBaseline: Number(baseline), hourlyRate: Number(rate) }),
    });
    if (response.ok) {
      setMessage("The public counter uses this baseline plus each project's savings.");
      await reload();
    }
  }

  async function createClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        company: form.get("company"),
        contact: form.get("contact"),
        email: form.get("email"),
        monthlyFee: Number(form.get("monthlyFee") || 0),
        annualRunRate: Number(form.get("annualRunRate") || 0),
      }),
    });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error || "Could not invite.");
      return;
    }
    setInvite({ email: body.email, password: body.password });
    event.currentTarget.reset();
    await reload();
  }

  return (
    <section className="admin">
      <p className="kicker">Owner</p>
      <h1 className="lede">The books.</h1>
      <div className="stat-row">
        <article className="stat"><span>Collected</span><b>{money(data.revenue.collected)}</b></article>
        <article className="stat"><span>Due</span><b>{money(data.revenue.due)}</b></article>
        <article className="stat"><span>Monthly</span><b>{money(data.revenue.mrr)}</b></article>
      </div>
      <p className="note">Clients have saved {money(data.revenue.savings.total)}. {money(data.revenue.savings.fromClients)} of that is on the accounts below. {money(data.revenue.savings.baseline)} is the baseline you set, for work from before these accounts.</p>
      <form className="form" onSubmit={saveSettings}>
        <label>Savings baseline, before these accounts<input value={baseline} onChange={(event) => setBaseline(event.target.value)} inputMode="decimal" /></label>
        <label>Hourly rate used on the public calculator<input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" /></label>
        <button className="btn" type="submit">Save counter</button>
      </form>
      {message ? <p className="note">{message}</p> : null}
      <h2>Clients</h2>
      <div className="client-list">
        {data.clients.map((client) => {
          const saved = client.projects.reduce((sum, project) => sum + project.savings, 0);
          return (
            <Link key={client.id} href={`/admin/clients/${client.id}`}>
              <strong>{client.company}</strong>
              <span>{client.email}</span>
              <span>{money(client.monthlyFee)} / mo · {money(saved)} saved</span>
            </Link>
          );
        })}
      </div>
      <h2>Invite a client</h2>
      <form className="form" onSubmit={createClient}>
        <label>Company<input name="company" required /></label>
        <label>Contact<input name="contact" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Monthly fee<input name="monthlyFee" inputMode="decimal" defaultValue="0" /></label>
        <label>Yearly savings run rate<input name="annualRunRate" inputMode="decimal" defaultValue="0" /></label>
        <button className="btn" type="submit">Create login</button>
      </form>
      {invite ? (
        <div className="password-reveal">
          <p>Shown once. Send it to them, then they should change it when Firebase Auth is connected.</p>
          <p>{invite.email}</p>
          <p><strong>{invite.password}</strong></p>
        </div>
      ) : null}
      <h2>Notes from the site</h2>
      {data.leads.length === 0 ? <p className="note">None yet.</p> : data.leads.map((lead) => (
        <article key={lead.id} className="lead">
          <strong>{lead.name} · {lead.company}</strong>
          <span>{lead.email}</span>
          <span>{lead.topic}</span>
          <p style={{ gridColumn: "1 / -1" }}>{lead.message}</p>
        </article>
      ))}
    </section>
  );
}

export function ClientEditor({ id }: { id: string }) {
  const { data, error } = useAdmin();
  const [client, setClient] = useState<Client | null>(null);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    const found = data?.clients.find((item) => item.id === id) || null;
    setClient(found);
  }, [data, id]);

  if (error) return <section className="admin"><p className="error">{error}</p></section>;
  if (!client) return <section className="admin"><p className="note">Opening the client.</p></section>;

  function patch(partial: Partial<Client>) {
    setClient((current) => current ? { ...current, ...partial } : current);
  }

  function patchProject(projectId: string, partial: Partial<Project>) {
    setClient((current) => current ? {
      ...current,
      projects: current.projects.map((project) => project.id === projectId ? { ...project, ...partial } : project),
    } : current);
  }

  function patchInvoice(invoiceId: string, partial: Partial<Invoice>) {
    setClient((current) => current ? {
      ...current,
      invoices: current.invoices.map((invoice) => invoice.id === invoiceId ? { ...invoice, ...partial } : invoice),
    } : current);
  }

  async function save() {
    const response = await fetch(`/api/admin/clients/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(client),
    });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error || "Could not save.");
      return;
    }
    setMessage("Saved. The public counter includes this client's project savings.");
    router.refresh();
  }

  return (
    <section className="admin">
      <p className="kicker">Client</p>
      <h1 className="lede">{client.company}</h1>
      <div className="editor">
        <label className="form">Company<input value={client.company} onChange={(event) => patch({ company: event.target.value })} /></label>
        <label className="form">Contact<input value={client.contact} onChange={(event) => patch({ contact: event.target.value })} /></label>
        <label className="form">Email<input value={client.email} onChange={(event) => patch({ email: event.target.value })} /></label>
        <label className="form">Monthly fee<input value={client.monthlyFee} inputMode="decimal" onChange={(event) => patch({ monthlyFee: Number(event.target.value) })} /></label>
        <label className="form">Yearly savings run rate<input value={client.annualRunRate} inputMode="decimal" onChange={(event) => patch({ annualRunRate: Number(event.target.value) })} /></label>
      </div>
      <h2>Projects</h2>
      {client.projects.map((project) => (
        <article key={project.id} className="project">
          <label>Name<input value={project.name} onChange={(event) => patchProject(project.id, { name: event.target.value })} /></label>
          <label>Summary<textarea value={project.summary} onChange={(event) => patchProject(project.id, { summary: event.target.value })} /></label>
          <label>Status
            <select value={project.status} onChange={(event) => patchProject(project.id, { status: event.target.value as Project["status"] })}>
              <option>In progress</option>
              <option>Live</option>
              <option>Handed off</option>
            </select>
          </label>
          <label>Started<input type="date" value={project.started} onChange={(event) => patchProject(project.id, { started: event.target.value })} /></label>
          <label>Delivered<input type="date" value={project.delivered || ""} onChange={(event) => patchProject(project.id, { delivered: event.target.value })} /></label>
          <label>Cost<input value={project.cost} inputMode="decimal" onChange={(event) => patchProject(project.id, { cost: Number(event.target.value) })} /></label>
          <label>Savings<input value={project.savings} inputMode="decimal" onChange={(event) => patchProject(project.id, { savings: Number(event.target.value) })} /></label>
          <label>Hours returned<input value={project.hoursReturned} inputMode="decimal" onChange={(event) => patchProject(project.id, { hoursReturned: Number(event.target.value) })} /></label>
          <label>Link<label><input value={project.links[0]?.href || ""} placeholder="https://" onChange={(event) => patchProject(project.id, { links: event.target.value ? [{ label: "Open project", href: event.target.value }] : [] })} /></label></label>
        </article>
      ))}
      <button className="btn-ghost" type="button" onClick={() => patch({
        projects: [...client.projects, {
          id: `p_${Math.random().toString(36).slice(2, 8)}`,
          name: "New project",
          summary: "",
          status: "In progress",
          started: new Date().toISOString().slice(0, 10),
          links: [],
          cost: 0,
          savings: 0,
          hoursReturned: 0,
        }],
      })}>Add project</button>
      <h2>Invoices</h2>
      {client.invoices.map((invoice) => (
        <article key={invoice.id} className="invoice">
          <label>Label<input value={invoice.label} onChange={(event) => patchInvoice(invoice.id, { label: event.target.value })} /></label>
          <label>Amount<input value={invoice.amount} inputMode="decimal" onChange={(event) => patchInvoice(invoice.id, { amount: Number(event.target.value) })} /></label>
          <label>Issued<input type="date" value={invoice.issued} onChange={(event) => patchInvoice(invoice.id, { issued: event.target.value })} /></label>
          <label>Status
            <select value={invoice.status} onChange={(event) => patchInvoice(invoice.id, { status: event.target.value as Invoice["status"] })}>
              <option>Due</option>
              <option>Paid</option>
              <option>Scheduled</option>
            </select>
          </label>
          <label>Kind
            <select value={invoice.kind} onChange={(event) => patchInvoice(invoice.id, { kind: event.target.value as Invoice["kind"] })}>
              <option value="invoice">One-off</option>
              <option value="subscription">Monthly</option>
            </select>
          </label>
        </article>
      ))}
      <button className="btn-ghost" type="button" onClick={() => patch({
        invoices: [...client.invoices, {
          id: `inv_${Math.random().toString(36).slice(2, 8)}`,
          label: "New invoice",
          amount: 0,
          issued: new Date().toISOString().slice(0, 10),
          status: "Due",
          kind: "invoice",
        }],
      })}>Add invoice</button>
      {message ? <p className="note">{message}</p> : null}
      <div className="row-actions">
        <button className="btn" type="button" onClick={save}>Save</button>
        <Link className="btn-ghost" href="/admin">All clients</Link>
        <Link className="btn-ghost" href={`/portal?client=${client.id}`}>View as they would</Link>
      </div>
    </section>
  );
}
