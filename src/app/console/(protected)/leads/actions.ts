"use server";

import { revalidatePath } from "next/cache";
import type { LeadStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function updateLeadStatusAction(id: string, status: LeadStatus) {
  const admin = await requireAdmin();
  const prev = await db.lead.findUnique({ where: { id }, select: { status: true } });
  if (!prev || prev.status === status) return;
  await db.$transaction([
    db.lead.update({ where: { id }, data: { status } }),
    db.leadActivity.create({
      data: {
        leadId: id,
        type: "STATUS_CHANGED",
        fromStatus: prev.status,
        toStatus: status,
        message: `Status changed from ${prev.status} to ${status}`,
        actorName: admin.name,
      },
    }),
  ]);
  revalidatePath("/console/leads");
  revalidatePath("/console");
}

export async function setLeadFollowUpAction(id: string, dateStr: string) {
  const admin = await requireAdmin();
  const followUpAt = dateStr ? new Date(dateStr) : null;
  await db.$transaction([
    db.lead.update({ where: { id }, data: { followUpAt } }),
    db.leadActivity.create({
      data: {
        leadId: id,
        type: "FOLLOW_UP_SET",
        message: followUpAt ? `Follow-up scheduled for ${followUpAt.toDateString()}` : "Follow-up date cleared",
        actorName: admin.name,
      },
    }),
  ]);
  revalidatePath("/console/leads");
}

export async function addLeadNoteAction(leadId: string, body: string) {
  const admin = await requireAdmin();
  const clean = body.trim();
  if (!clean) return;
  await db.$transaction([
    db.leadNote.create({ data: { leadId, authorId: admin.id, body: clean } }),
    db.leadActivity.create({
      data: { leadId, type: "NOTE_ADDED", message: clean.slice(0, 200), actorName: admin.name },
    }),
  ]);
  revalidatePath("/console/leads");
}
