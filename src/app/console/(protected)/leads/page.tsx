import { db } from "@/lib/db";
import LeadsClient from "./LeadsClient";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const rows = await db.lead.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      service: { select: { name: true } },
      submission: { select: { message: true } },
      notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
      activities: { orderBy: { createdAt: "desc" }, take: 25 },
    },
  });

  const serialized = rows.map((l) => ({
    id: l.id,
    fullName: l.fullName,
    email: l.email,
    phone: l.phone,
    company: l.company,
    serviceName: l.service?.name ?? null,
    budget: l.budget,
    status: l.status,
    followUpAt: l.followUpAt ? l.followUpAt.toISOString() : null,
    source: l.source,
    createdAt: l.createdAt.toISOString(),
    submissionMessage: l.submission?.message ?? null,
    notes: l.notes.map((n) => ({
      id: n.id,
      body: n.body,
      authorName: n.author?.name ?? "Admin",
      createdAt: n.createdAt.toISOString(),
    })),
    activities: l.activities.map((a) => ({
      id: a.id,
      type: a.type,
      message: a.message,
      actorName: a.actorName,
      createdAt: a.createdAt.toISOString(),
    })),
  }));

  return <LeadsClient leads={serialized} initialId={id} />;
}
