import Link from "next/link";
import { Hero } from "@/components/Hero";
import { HomeSections } from "@/components/HomeSections";
import { getPublicSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Page() {
  const snap = await getPublicSnapshot();
  return (
    <>
      <Hero savings={snap.savings} />
      <HomeSections snap={snap} />
      <section className="band">
        <p className="kicker">A call</p>
        <h2 className="lede">Tell us what the operation needs.</h2>
        <p className="sub">Write to Josh, or call. There is no automated sales sequence on the other end.</p>
        <p>
          <Link className="btn" href="/contact">Book a call</Link>
        </p>
      </section>
    </>
  );
}
