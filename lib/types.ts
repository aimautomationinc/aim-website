export type ProjectStatus = "In progress" | "Live" | "Handed off";
export type InvoiceStatus = "Paid" | "Due" | "Scheduled";
export type InvoiceKind = "invoice" | "subscription";

export type ProjectLink = { label: string; href: string };

export type Project = {
  id: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  started: string;
  delivered?: string;
  links: ProjectLink[];
  cost: number;
  savings: number;
  hoursReturned: number;
};

export type Invoice = {
  id: string;
  label: string;
  amount: number;
  issued: string;
  status: InvoiceStatus;
  kind: InvoiceKind;
  paidAt?: string;
  stripeSessionId?: string;
};

export type Client = {
  id: string;
  company: string;
  contact: string;
  email: string;
  monthlyFee: number;
  annualRunRate: number;
  stripeCustomerId: string | null;
  projects: Project[];
  invoices: Invoice[];
};

export type CaseStudy = {
  id: string;
  sector: string;
  before: string;
  built: string;
  result: string;
  metricLabel: string;
  metricValue: number;
  hours: number;
};

export type Lead = {
  id: string;
  name: string;
  email: string;
  company: string;
  message: string;
  topic: string;
  createdAt: string;
};

export type Settings = {
  savingsBaseline: number;
  hourlyRate: number;
};

export type Store = {
  settings: Settings;
  clients: Client[];
  cases: CaseStudy[];
  leads: Lead[];
};

export type PublicSnapshot = {
  savings: {
    total: number;
    baseline: number;
    fromClients: number;
    runRate: number;
    perSecond: number;
  };
  hourlyRate: number;
  cases: CaseStudy[];
};

export type Session = {
  role: "admin" | "client";
  email: string;
  clientId?: string;
  exp: number;
};

export type DemoUser = {
  email: string;
  password: string;
  role: "admin" | "client";
  clientId?: string;
};
