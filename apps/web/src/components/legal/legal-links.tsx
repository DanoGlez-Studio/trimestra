import Link from "next/link";
import { connection } from "next/server";
import { LEGAL_PAGES } from "@/lib/legal/content";
import { getLegalOwner } from "@/lib/legal/owner";

/** Footer links to the legal pages, only where they exist (hosted edition). */
export async function LegalLinks() {
  await connection();
  if (!getLegalOwner()) return null;
  return Object.entries(LEGAL_PAGES).map(([slug, page]) => (
    <Link key={slug} href={`/legal/${slug}`} className="text-muted no-underline hover:text-ink">
      {page.title}
    </Link>
  ));
}
