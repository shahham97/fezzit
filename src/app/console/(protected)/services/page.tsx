import { db } from "@/lib/db";
import ServicesClient from "./ServicesClient";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const [services, categories] = await Promise.all([
    db.service.findMany({
      where: { deletedAt: null },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: { category: { select: { name: true } } },
    }),
    db.serviceCategory.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);

  const serialized = services.map((s) => ({
    ...s,
    priceFrom: s.priceFrom ? s.priceFrom.toString() : null,
    priceTo: s.priceTo ? s.priceTo.toString() : null,
  }));

  return <ServicesClient services={serialized} categories={categories} />;
}
