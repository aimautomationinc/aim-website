import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <p className="kicker">Aim Automation Inc.</p>
          <p>Custom software, apps, websites, and the automations between them.</p>
          <p>A studio run by Joshua Friedman.</p>
        </div>
        <div>
          <p>4 Hershel Terrace<br />Monsey, NY 10952</p>
          <p><a href="tel:+18456422224">(845) 642-2224</a></p>
          <p><a href="mailto:Josh@aimautomationinc.com">Josh@aimautomationinc.com</a></p>
        </div>
        <div>
          <p><Link href="/contact">Book a call</Link></p>
          <p><Link href="/login">Client login</Link></p>
          <p><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></p>
        </div>
      </div>
      <p>© {new Date().getFullYear()} Aim Automation Inc.</p>
    </footer>
  );
}
