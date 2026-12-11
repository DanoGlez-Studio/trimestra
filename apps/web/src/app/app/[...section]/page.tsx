import { AppNotFound } from "@/components/app/app-not-found";

export const metadata = { title: "Página no encontrada" };

/** Catches every address without a page of its own, so it keeps the app around it. */
export default function UnknownSectionPage() {
  return <AppNotFound />;
}
