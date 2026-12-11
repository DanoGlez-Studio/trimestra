import { PageHeader } from "@/components/app/page-header";
import { NewsFeed } from "@/components/news/news-feed";

export const metadata = { title: "Novedades" };

export default function AppNewsPage() {
  return (
    <>
      <PageHeader title="Novedades" subtitle="Lo último que hemos añadido y lo que viene después" />
      <main className="px-7 py-6 max-sm:px-4">
        <NewsFeed />
      </main>
    </>
  );
}
