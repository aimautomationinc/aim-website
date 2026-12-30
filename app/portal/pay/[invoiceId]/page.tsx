import { PayScreen } from "@/components/portal/PortalScreens";

export const metadata = { title: "Pay" };

export default async function PayPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  return <PayScreen invoiceId={invoiceId} />;
}
