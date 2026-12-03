"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addTechCategoryAction, deleteTechnologyAction, saveTechnologyAction } from "./actions";

type TechCat = {
  id: string;
  name: string;
  description: string | null;
  technologies: Array<{ id: string; name: string; description: string | null; isVisible: boolean; categoryId: string }>;
};

export default function TechClient({ categories }: { categories: TechCat[] }) {
  const router = useRouter();
  const [catName, setCatName] = useState("");
  const [techName, setTechName] = useState("");
  const [techDesc, setTechDesc] = useState("");
  const [techCatId, setTechCatId] = useState(categories[0]?.id ?? "");
  const [pending, start] = useTransition();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-gold">Stack</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-silver">Technology &amp; Expertise</h1>
        <p className="text-xs text-steel mt-1">Changes reflect automatically in the homepage expertise section.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!techName.trim() || !techCatId) return;
            start(async () => {
              await saveTechnologyAction({ name: techName, description: techDesc, categoryId: techCatId, isVisible: true });
              setTechName("");
              setTechDesc("");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-5 space-y-3"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Add Technology</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              required
              value={techName}
              onChange={(e) => setTechName(e.target.value)}
              placeholder="Name (e.g. Next.js)"
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <select
              value={techCatId}
              onChange={(e) => setTechCatId(e.target.value)}
              className="rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            >
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              value={techDesc}
              onChange={(e) => setTechDesc(e.target.value)}
              placeholder="Short description..."
              className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <button type="submit" disabled={pending} className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-obsidian cursor-pointer">
              Add
            </button>
          </div>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!catName.trim()) return;
            start(async () => {
              await addTechCategoryAction(catName, "");
              setCatName("");
              router.refresh();
            });
          }}
          className="rounded-2xl glass-panel p-5 space-y-3"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Add Category</p>
          <div className="flex gap-2">
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name (e.g. Cloud & DevOps)"
              className="flex-1 rounded-lg bg-obsidian border border-white/12 px-3 py-2 text-xs text-silver"
            />
            <button type="submit" disabled={pending} className="rounded-lg border border-white/15 px-4 py-2 text-xs text-silver cursor-pointer">
              Create
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <div key={cat.id} className="rounded-2xl glass-panel p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-silver">{cat.name}</h2>
            <ul className="space-y-2">
              {cat.technologies.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-2 border-t border-white/[0.06] pt-2 text-xs">
                  <div>
                    <p className={t.isVisible ? "text-silver font-medium" : "text-steel line-through"}>{t.name}</p>
                    {t.description && <p className="text-[11px] text-steel">{t.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        start(async () => {
                          await saveTechnologyAction({
                            id: t.id,
                            name: t.name,
                            description: t.description ?? "",
                            categoryId: t.categoryId,
                            isVisible: !t.isVisible,
                          });
                          router.refresh();
                        })
                      }
                      className="text-gold hover:underline cursor-pointer"
                    >
                      {t.isVisible ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        start(async () => {
                          await deleteTechnologyAction(t.id);
                          router.refresh();
                        })
                      }
                      className="text-red-400 hover:underline cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
