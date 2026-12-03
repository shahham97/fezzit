import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/csv";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return new NextResponse("Unauthorized", { status: 401 });

  const rows = await db.formSubmission.findMany({
    orderBy: { createdAt: "desc" },
    include: { service: { select: { name: true } } },
  });

  const csv = toCsv(
    ["ID", "Date", "Full Name", "Email", "Phone", "Service", "Budget", "Status", "Source Page", "UTM Source", "Message"],
    rows.map((r) => [
      r.id,
      r.createdAt.toISOString(),
      r.fullName,
      r.email,
      r.phone ?? "",
      r.service?.name ?? r.serviceName ?? "",
      r.budget ?? "",
      r.status,
      r.sourcePage ?? "",
      r.utmSource ?? "",
      r.message ?? "",
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fezzit-submissions-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
