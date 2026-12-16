# Aim Automation Inc.

The public site and client portal for Aim Automation Inc. Custom software, apps, websites, and business automations. Monsey, New York.

The homepage is a scroll story. The page stays still while a machine assembles: custom software, then an app, a website, and an automation. At the end it powers on and the savings counter — the sum of every client’s savings, plus a baseline you can edit — rolls up and keeps ticking for the visit.

## Preview logins

These are fake accounts in the demo store. They are not real clients.

| Who | Email | Password |
| --- | --- | --- |
| Owner (Joshua Friedman’s admin) | `owner@aimautomation.demo` | `AimOwner-2026` |
| Demo client, Northline Facilities | `jordan@northline.example` | `Northline-2026` |
| Second client, to confirm accounts stay separate | `avery@lumen.example` | `Lumen-2026` |

Also seeded, same pattern: `samir@kepler.example` / `Kepler-2026` and `remy@harbor.example` / `Harbor-2026`.

Public pages never show these company names. Case studies say “Regional HVAC company”, “Multi-location clinic”, and “Parts distributor”.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Without Firebase or Stripe keys, the app uses `data/store.json`. Admin edits are written to `data/store.local.json` (gitignored) on the machine that is running the server. That is enough for a single preview server. Production should use Firebase, below.

`?hour=13` forces the daytime theme. `?hour=22` forces night. `?at=1` opens the hero already powered on.

Sound is off until someone turns it on. The cursor, the magnetic buttons, and the scroll story step aside when the device asks for reduced motion. On a phone, swipe the hero instead of scrolling the page; the chapters after it use normal touch scrolling.

## What the owner needs to add

### 1. Stripe test keys

In the [Stripe test dashboard](https://dashboard.stripe.com/test/apikeys):

- `STRIPE_SECRET_KEY` = `sk_test_...`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` = `pk_test_...` (Checkout uses the secret key; the publishable key is kept for a future card form)
- `STRIPE_WEBHOOK_SECRET` = `whsec_...`

Webhook endpoint:

`https://YOUR_DOMAIN/api/stripe/webhook`

Events to send:

- `checkout.session.completed`
- `invoice.paid`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Local forwarding:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Test card: `4242 4242 4242 4242`, any future date, any CVC, any ZIP.

Until those keys exist, **Pay** on an invoice records a preview payment in the demo store and never charges a card. With the keys, the same button opens Stripe Checkout (one-off invoices) or a monthly subscription, and **Manage billing** opens the Stripe Customer Portal after the first successful checkout has created a customer.

No Price IDs need to be created by hand. Checkout builds the price from the invoice amount or the client’s monthly fee.

### 2. Firebase project

Create a Firebase project, enable Authentication (email/password) and Firestore, then set:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT` = the service account JSON, as one line

Deploy the rules:

```bash
firebase deploy --only firestore:rules
```

`firestore.rules` lets a signed-in client read only `clients/{their uid}` and its projects and invoices. Admins are users with a document at `admins/{uid}` or the custom claim `admin: true`. Case studies are public and contain no client names. The public counter reads `settings/public`, which stores totals only.

Seed the demo records into that project (put the service account at `service-account.json` or in `FIREBASE_SERVICE_ACCOUNT`):

```bash
node scripts/seed-firestore.mjs
```

The script creates the Auth users from `data/users.seed.json` and the Firestore documents from `data/store.json`. Change those passwords after the first real login. Invites from the admin screen create an Auth user when Firebase is configured, and show a one-time password.

`DEMO_AUTH_SECRET` signs the session cookie. Set a long random value before any public deploy.

### 3. Domain

Point `aimautomationinc.com` at the host when you are ready to replace the current site. Until then, use the preview URL.

`NEXT_PUBLIC_SITE_URL` must be the public origin (`https://aimautomationinc.com`). Stripe success and cancel URLs are built from it.

### Optional assistant

The “Talk to Aim” widget is a small scripted guide. To swap in a model later:

```
AIM_ASSISTANT_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

If the model call fails, the scripted guide answers instead.

## Deploy

### Netlify

This repo includes `netlify.toml` for Next.js. Create a **new** site so the current `aimautomationinc.netlify.app` is not overwritten. Set the environment variables above, then deploy the `main` branch when it is ready. Branch deploys are the preview.

### Firebase Hosting

```bash
npm install -g firebase-tools
firebase experiments:enable webframeworks
firebase init hosting
firebase deploy
```

`firebase.json` already points Hosting at this Next.js app and Firestore at `firestore.rules`. The webhook stays on the Next.js route `/api/stripe/webhook` of that Hosting URL. A preview channel:

```bash
firebase hosting:channel:deploy preview
```

### Vercel

Import the GitHub repo. Framework preset Next.js. Add the same environment variables. Each pull request gets a preview URL.

## Savings counter

`settings.savingsBaseline` plus the sum of `projects[].savings` across every client. The admin screen edits the baseline. Per-client savings and the yearly run rate are edited on that client. The “saved while you’ve been here” line uses the sum of `annualRunRate` spread across the year, counted from the moment the visit started.

## Security

- Demo mode: httpOnly signed cookie. Portal and admin APIs refuse a session that asks for someone else’s client id.
- Firebase mode: the same cookie is issued only after Firebase Auth accepts the password. Firestore rules are the backstop if the client config is ever used directly. The service account bypasses rules, and the server checks the session before it reads or writes.
- Public responses do not include client names, emails, or invoices.
