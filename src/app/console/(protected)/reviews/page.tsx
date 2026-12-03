import { db } from "@/lib/db";
import ReviewsClient from "./ReviewsClient";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await db.review.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] });
  return <ReviewsClient reviews={reviews} />;
}
