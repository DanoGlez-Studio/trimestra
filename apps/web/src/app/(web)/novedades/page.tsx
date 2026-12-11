import type { Metadata } from "next";
import { NewsFeed } from "@/components/news/news-feed";

export const metadata: Metadata = {
  title: "Novedades",
  description: "Lo último que hemos añadido a Trimestra y en qué estamos trabajando ahora.",
};

export default function NewsPage() {
  return (
    <div className="mx-auto flex max-w-[1160px] flex-col gap-10 px-6 py-16 sm:py-20">
      <div className="flex max-w-[720px] flex-col gap-4">
        <h1 className="m-0 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Novedades</h1>
        <p className="m-0 text-lg leading-relaxed text-muted">
          Lo último que hemos añadido a Trimestra y en qué estamos trabajando ahora.
        </p>
      </div>
      <NewsFeed />
    </div>
  );
}
