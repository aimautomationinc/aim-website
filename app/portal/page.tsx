import { Suspense } from "react";
import { PortalHome } from "@/components/portal/PortalScreens";

export const metadata = { title: "Portal" };

export default function PortalPage() {
  return (
    <Suspense fallback={<section className="portal"><p className="note">Opening your portal.</p></section>}>
      <PortalHome />
    </Suspense>
  );
}
