import { AdminTabs } from "@/components/admin/admin-tabs";
import { PromoCodeForm } from "@/components/admin/promo-code-form";
import { PromoCodesTable } from "@/components/admin/promo-codes-table";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin/access";
import { getAdminPromoCodes } from "@/lib/admin/data";

export const metadata = { title: "Códigos de descuento", robots: { index: false } };

export default async function AdminPromoCodesPage() {
  await requireAdmin();
  const codes = await getAdminPromoCodes();

  return (
    <>
      <PageHeader title="Códigos de descuento" subtitle="Se escriben en la página de pago, al elegir un plan" />
      <main className="flex flex-col gap-5 px-7 py-6 max-sm:px-4">
        <AdminTabs current="codigos" />
        {codes ? (
          <>
            <Card>
              <CardHeader title="Crear un código" />
              <PromoCodeForm />
            </Card>
            <Card>
              <CardHeader title="Códigos" />
              {codes.length > 0 ? (
                <PromoCodesTable codes={codes} />
              ) : (
                <p className="m-0 border-t border-border px-[18px] py-4 text-sm text-muted">
                  Todavía no has creado ningún código.
                </p>
              )}
            </Card>
          </>
        ) : (
          <Card className="px-[18px] py-4 text-sm text-muted">
            No hemos podido cargar los códigos, o los cobros no están activados en esta instalación.
          </Card>
        )}
      </main>
    </>
  );
}
