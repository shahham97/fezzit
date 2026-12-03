import { db } from "@/lib/db";
import BlogClient from "./BlogClient";

export const dynamic = "force-dynamic";

export default async function AdminBlogPage() {
  const [posts, categories] = await Promise.all([
    db.blogPost.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      include: { category: { select: { name: true } }, tags: { select: { name: true } } },
    }),
    db.blogCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const serialized = posts.map((p) => ({
    ...p,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    updatedAt: p.updatedAt.toISOString(),
    categoryName: p.category?.name ?? null,
    tags: p.tags.map((t) => t.name),
  }));

  return <BlogClient posts={serialized} categories={categories} />;
}
