"use client";

import { useId, useState } from "react";
import { ButtonLink, InsightCard } from "@/components/ui";

export type InsightItem = { id: number; slug: string; title: string; excerpt: string | null; category: string | null; categorySlug: string | null; date: string; minutes: number };
export type Topic = { slug: string; name: string };

/** Topic filter over the server-rendered list. Without JavaScript every card shows and the topic links still work. */
export function InsightsFilter({ items, topics, label, allLabel }: { items: InsightItem[]; topics: Topic[]; label: string; allLabel: string }) {
  const [topic, setTopic] = useState<string | null>(null);
  const statusId = useId();
  const shown = topic ? items.filter((i) => i.categorySlug === topic) : items;
  const current = topics.find((t) => t.slug === topic);
  return (
    <div className="ins-filter">
      {topics.length > 1 && (
        <div className="ins-chips" role="group" aria-label={label} aria-describedby={statusId}>
          <button type="button" className="ins-chip" aria-pressed={topic === null} onClick={() => setTopic(null)}>
            {allLabel}
          </button>
          {topics.map((t) => (
            <button key={t.slug} type="button" className="ins-chip" aria-pressed={topic === t.slug} onClick={() => setTopic(t.slug)}>
              {t.name}
            </button>
          ))}
        </div>
      )}
      <p id={statusId} className="mono ins-count" aria-live="polite">
        {shown.length} article{shown.length === 1 ? "" : "s"}
        {current ? ` in ${current.name}` : ""}
      </p>
      <div className="ins-grid">
        {shown.map((i) => (
          <InsightCard key={i.id} href={`/blog/${i.slug}`} title={i.title} category={i.category ?? undefined} date={i.date} minutes={i.minutes || undefined} excerpt={i.excerpt ?? undefined} />
        ))}
      </div>
      {current && (
        <ButtonLink href={`/blog/category/${current.slug}`} variant="ghost">
          {`Every article in ${current.name}`}
        </ButtonLink>
      )}
    </div>
  );
}
