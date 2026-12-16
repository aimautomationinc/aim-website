import type { PublicSnapshot, Store } from "./types";
import { perSecond } from "./money";

export function summarize(store: Store): PublicSnapshot["savings"] {
  const fromClients = store.clients.reduce(
    (sum, client) => sum + client.projects.reduce((inner, project) => inner + project.savings, 0),
    0,
  );
  const runRate = store.clients.reduce((sum, client) => sum + client.annualRunRate, 0);
  const baseline = store.settings.savingsBaseline || 0;
  return {
    total: baseline + fromClients,
    baseline,
    fromClients,
    runRate,
    perSecond: perSecond(runRate),
  };
}

export function publicSnapshot(store: Store): PublicSnapshot {
  return {
    savings: summarize(store),
    hourlyRate: store.settings.hourlyRate,
    cases: store.cases,
  };
}

export function revenueOf(store: Store) {
  const invoices = store.clients.flatMap((client) =>
    client.invoices.map((invoice) => ({ ...invoice, company: client.company, clientId: client.id })),
  );
  const collected = invoices.filter((invoice) => invoice.status === "Paid").reduce((sum, invoice) => sum + invoice.amount, 0);
  const due = invoices.filter((invoice) => invoice.status === "Due").reduce((sum, invoice) => sum + invoice.amount, 0);
  const mrr = store.clients.reduce((sum, client) => sum + client.monthlyFee, 0);
  return { collected, due, mrr, invoices, savings: summarize(store) };
}
