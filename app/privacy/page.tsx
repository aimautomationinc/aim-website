export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="legal">
      <p className="kicker">Privacy</p>
      <h1 className="lede">What we keep.</h1>
      <p>Aim Automation Inc., 4 Hershel Terrace, Monsey, NY 10952, collects what you send us: a name, an email, a company, and the note in the form. We use it to answer you. We do not sell it.</p>
      <p>If you are a client, the portal holds your projects, costs, savings, and invoices. You see your own. Other clients do not. Payments are handled by Stripe. We store the status of an invoice, not your card number.</p>
      <p>Write to Josh@aimautomationinc.com to ask for a copy or a deletion.</p>
    </article>
  );
}
