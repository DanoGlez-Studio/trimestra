import { formatLongDate } from "@trimestra/core";
import { Card } from "@/components/ui/card";
import { Chip, type ChipTone } from "@/components/ui/status-chip";
import { LATEST_NEWS_ID, NEWS, ROADMAP, type NewsKind, type RoadmapItem } from "@/lib/news";
import { MarkNewsSeen } from "./mark-news-seen";

const KIND: Record<NewsKind, { label: string; tone: ChipTone }> = {
  new: { label: "Nuevo", tone: "ok" },
  improved: { label: "Mejora", tone: "info" },
  fixed: { label: "Corregido", tone: "neutral" },
};

const ROADMAP_STATUS: Record<RoadmapItem["status"], { label: string; tone: ChipTone }> = {
  in_progress: { label: "En marcha", tone: "warn" },
  next: { label: "Después", tone: "neutral" },
};

/** Published news and what is coming, shared by the app and the public website. */
export function NewsFeed() {
  return (
    <div className={`grid items-start gap-6 ${ROADMAP.length > 0 ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}>
      <MarkNewsSeen latestId={LATEST_NEWS_ID} />

      <section aria-labelledby="news-published" className="flex flex-col gap-4">
        <h2 id="news-published" className="font-display text-lg font-semibold">
          Ya disponible
        </h2>
        {NEWS.map((entry) => (
          <Card key={entry.id} id={entry.id} className="flex flex-col gap-3 p-[22px]" aria-labelledby={`${entry.id}-title`}>
            <time dateTime={entry.date} className="text-[13px] text-muted">
              {formatLongDate(entry.date)}
            </time>
            <h3 id={`${entry.id}-title`} className="font-display text-[22px] font-bold">
              {entry.title}
            </h3>
            <p className="text-sm leading-relaxed text-muted">{entry.summary}</p>
            <ul className="flex flex-col gap-2.5 border-t border-border pt-4">
              {entry.changes.map((change) => (
                <li key={change.text} className="flex items-start gap-3 text-sm leading-relaxed">
                  <span className="w-[78px] shrink-0">
                    <Chip tone={KIND[change.kind].tone}>{KIND[change.kind].label}</Chip>
                  </span>
                  <span>{change.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>

      {ROADMAP.length > 0 && (
        <section aria-labelledby="news-roadmap" className="flex flex-col gap-4">
          <h2 id="news-roadmap" className="font-display text-lg font-semibold">
            En qué estamos trabajando
          </h2>
          <ul className="divide-y divide-border rounded border border-border bg-surface">
            {ROADMAP.map((item) => (
              <li key={item.title} className="flex flex-col items-start gap-2 p-[18px]">
                <Chip tone={ROADMAP_STATUS[item.status].tone}>{ROADMAP_STATUS[item.status].label}</Chip>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="text-[13px] leading-relaxed text-muted">{item.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
