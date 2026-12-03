import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import FormsClient from "./FormsClient";

export const dynamic = "force-dynamic";

export default async function AdminFormsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const [rows, formSettings] = await Promise.all([
    db.formSubmission.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        service: { select: { name: true } },
        lead: { select: { id: true, status: true } },
      },
    }),
    getSettings("form"),
  ]);

  const serialized = rows.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    email: r.email,
    phone: r.phone,
    serviceName: r.service?.name ?? r.serviceName,
    budget: r.budget,
    message: r.message,
    status: r.status,
    sourcePage: r.sourcePage,
    utmSource: r.utmSource,
    utmCampaign: r.utmCampaign,
    createdAt: r.createdAt.toISOString(),
    lead: r.lead,
  }));

  return <FormsClient submissions={serialized} initialSelectedId={id} formSettings={formSettings} />;
}
