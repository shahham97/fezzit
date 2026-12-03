import { db } from "@/lib/db";
import TechClient from "./TechClient";

export const dynamic = "force-dynamic";

export default async function AdminTechnologiesPage() {
  const categories = await db.technologyCategory.findMany({
    orderBy: { order: "asc" },
    include: { technologies: { orderBy: { order: "asc" } } },
  });
  return <TechClient categories={categories} />;
}
