import { SiteFooter } from "@/components/web/site-footer";
import { SiteHeader } from "@/components/web/site-header";

export default function WebLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="light" className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
