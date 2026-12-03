import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/csv";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return new NextResponse("Unauthorized", { status: 401 });

  const rows = await db.lead.findMany({
    orderBy: { createdAt: "desc" },
    include: { service: { select: { name: true } } },
  });

  const csv = toCsv(
    ["ID", "Created", "Name", "Email", "Phone", "Company", "Service", "Budget", "Status", "Follow-Up", "Source"],
    rows.map((r) => [
      r.id,
      r.createdAt.toISOString(),
      r.fullName,
      r.email,
      r.phone ?? "",
      r.company ?? "",
      r.service?.name ?? "",
      r.budget ?? "",
      r.status,
      r.followUpAt ? r.followUpAt.toISOString() : "",
      r.source ?? "",
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fezzit-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
