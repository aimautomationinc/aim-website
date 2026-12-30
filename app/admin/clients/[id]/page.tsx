import { ClientEditor } from "@/components/admin/AdminScreens";

export const metadata = { title: "Client" };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientEditor id={id} />;
}
