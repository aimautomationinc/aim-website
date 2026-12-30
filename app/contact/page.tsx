import { Suspense } from "react";
import { ContactForm } from "@/components/ContactForm";

export const metadata = { title: "Book a call" };

export default function ContactPage() {
  return (
    <section className="legal" style={{ maxWidth: 760 }}>
      <p className="kicker">Book a call</p>
      <h1 className="lede">Tell us what the operation needs.</h1>
      <p className="sub">Aim Automation Inc. · 4 Hershel Terrace, Monsey, NY 10952</p>
      <Suspense fallback={<p className="note">One moment.</p>}>
        <ContactForm />
      </Suspense>
    </section>
  );
}
