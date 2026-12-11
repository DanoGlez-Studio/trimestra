import { formatDate } from "@trimestra/core";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LegalText } from "@/components/legal/legal-text";
import { ListSkeleton } from "@/components/ui/states";
import { LEGAL_PAGES, LEGAL_VERSION, type LegalSlug } from "@/lib/legal/content";
import { getLegalOwner } from "@/lib/legal/owner";
import { fillPlaceholders } from "@/lib/legal/text";

interface LegalPageProps {
  params: Promise<{ slug: string }>;
}

const isLegalSlug = (slug: string): slug is LegalSlug => Object.hasOwn(LEGAL_PAGES, slug);

export async function generateMetadata({ params }: LegalPageProps) {
  const { slug } = await params;
  return { title: isLegalSlug(slug) ? LEGAL_PAGES[slug].title : "No encontrado" };
}

export default function LegalPage({ params }: LegalPageProps) {
  return (
    <article className="mx-auto flex max-w-[760px] flex-col gap-4 px-6 py-16">
      <Suspense fallback={<ListSkeleton rows={8} label="Cargando" />}>
        <LegalContent params={params} />
      </Suspense>
    </article>
  );
}

/** The owner's data is read per request: it must not be baked into the public image. */
async function LegalContent({ params }: LegalPageProps) {
  await connection();
  const { slug } = await params;
  const owner = getLegalOwner();
  if (!owner || !isLegalSlug(slug)) notFound();
  const page = LEGAL_PAGES[slug];
  return (
    <>
      <h1 className="m-0 font-display text-4xl font-bold tracking-tight text-ink">{page.title}</h1>
      <p className="m-0 text-sm text-muted">Versión del {formatDate(LEGAL_VERSION)}</p>
      <LegalText text={fillPlaceholders(page.body, { ...owner })} />
    </>
  );
}
