import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import {
  findRate,
  formatDate,
  formatEUR,
  type InvoiceStatus,
  type InvoiceTotals,
} from "@trimestra/core";
import type { Client, Invoice, Profile } from "@/lib/data/types";

/** Same shape as `InvoiceView` in `@/lib/data`, kept local to avoid `server-only`. */
export type InvoiceView = Invoice & {
  client: Client;
  totals: InvoiceTotals;
  paid: number;
  due: number;
  displayStatus: InvoiceStatus;
  exemptionNote?: string;
};

const ACCENT = "#0F63D6";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#111827",
    paddingTop: 42,
    paddingHorizontal: 45,
    paddingBottom: 36,
    borderTopWidth: 6,
    borderTopColor: ACCENT,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  logo: {
    width: 128,
    height: 45,
    backgroundColor: "#F3F4F6",
    color: "#4B5563",
    fontSize: 9,
    textAlign: "center",
    paddingTop: 16,
  },
  titleBlock: {
    alignItems: "flex-end",
  },
  title: {
    fontFamily: "Helvetica-Bold",
    fontSize: 22,
    letterSpacing: 0.8,
  },
  number: {
    fontFamily: "Courier",
    fontSize: 12,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#D1D5DB",
    paddingVertical: 10,
    marginBottom: 18,
  },
  metaCell: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 9,
    color: "#4B5563",
    marginBottom: 2,
  },
  metaValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
  },
  parties: {
    flexDirection: "row",
    gap: 24,
    marginBottom: 18,
  },
  party: {
    flex: 1,
  },
  partyLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: ACCENT,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  partyName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    marginBottom: 2,
  },
  partyLine: {
    marginBottom: 1,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1.5,
    borderBottomColor: "#111827",
    paddingBottom: 6,
    marginBottom: 2,
  },
  tableHeaderCell: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: "#4B5563",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingVertical: 8,
  },
  colDesc: { flex: 1, paddingRight: 8 },
  colQty: { width: 52, textAlign: "right" },
  colPrice: { width: 82, textAlign: "right" },
  colTotal: { width: 82, textAlign: "right" },
  totals: {
    marginTop: 14,
    marginLeft: "auto",
    width: 220,
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  totalsMuted: {
    color: "#4B5563",
  },
  totalFinal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTopWidth: 1.5,
    borderTopColor: "#111827",
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
  },
  totalValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 18,
  },
  notesBlock: {
    marginTop: 18,
    fontSize: 9,
    color: "#4B5563",
  },
  notesLine: {
    marginBottom: 4,
  },
  paymentBox: {
    marginTop: 16,
    backgroundColor: "#F3F4F6",
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  paymentTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: "#111827",
    marginBottom: 3,
  },
  footer: {
    position: "absolute",
    left: 45,
    right: 45,
    bottom: 28,
    borderTopWidth: 1,
    borderTopColor: "#D1D5DB",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 9,
    color: "#4B5563",
  },
});

function displayNumber(invoice: Pick<InvoiceView, "number" | "status">): string {
  if (invoice.status === "draft" || invoice.number === "Borrador") return "Borrador";
  return invoice.number;
}

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}

function InvoiceDocument({ invoice, profile }: { invoice: InvoiceView; profile: Profile }) {
  const taxRate = findRate(profile.region, invoice.taxRateId);
  const number = displayNumber(invoice);
  const exemptionNote = invoice.exemptionNote ?? taxRate.exemptionNote;
  const contactBits = [profile.phone, profile.email].filter(Boolean).join(" · ");

  return (
    <Document title={`Factura ${number}`} author={profile.name} language="es">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.logo}>Logo del titular</Text>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>FACTURA</Text>
            <Text style={styles.number}>N.º {number}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Fecha de emisión</Text>
            <Text style={styles.metaValue}>{formatDate(invoice.date)}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Vencimiento</Text>
            <Text style={styles.metaValue}>
              {invoice.dueDate ? formatDate(invoice.dueDate) : "—"}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Forma de pago</Text>
            <Text style={styles.metaValue}>{invoice.paymentMethod || "—"}</Text>
          </View>
        </View>

        <View style={styles.parties}>
          <View style={styles.party}>
            <Text style={styles.partyLabel}>EMISOR</Text>
            <Text style={styles.partyName}>{profile.name}</Text>
            <Text style={styles.partyLine}>NIF {profile.nif}</Text>
            <Text style={styles.partyLine}>{profile.address}</Text>
            {contactBits ? <Text style={styles.partyLine}>{contactBits}</Text> : null}
          </View>
          <View style={styles.party}>
            <Text style={styles.partyLabel}>CLIENTE</Text>
            <Text style={styles.partyName}>{invoice.client.name}</Text>
            <Text style={styles.partyLine}>NIF {invoice.client.nif}</Text>
            <Text style={styles.partyLine}>{invoice.client.address}</Text>
            {invoice.client.email ? (
              <Text style={styles.partyLine}>{invoice.client.email}</Text>
            ) : null}
          </View>
        </View>

        <View>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDesc]}>Descripción</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>Cant.</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>Precio</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Total</Text>
          </View>
          {invoice.lines.map((line, index) => (
            <View key={`${line.description}-${index}`} style={styles.tableRow} wrap={false}>
              <Text style={styles.colDesc}>{line.description}</Text>
              <Text style={styles.colQty}>{line.quantity}</Text>
              <Text style={styles.colPrice}>{formatEUR(line.unitPrice)}</Text>
              <Text style={styles.colTotal}>{formatEUR(invoice.totals.lineTotals[index] ?? 0)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalsRow}>
            <Text>Base imponible</Text>
            <Text>{formatEUR(invoice.totals.base)}</Text>
          </View>
          <View style={styles.totalsRow}>
            <Text>{taxRate.label}</Text>
            <Text>{formatEUR(invoice.totals.tax)}</Text>
          </View>
          {invoice.irpfPercent > 0 ? (
            <View style={[styles.totalsRow, styles.totalsMuted]}>
              <Text>IRPF {formatPercent(invoice.irpfPercent)} %</Text>
              <Text>-{formatEUR(invoice.totals.irpf)}</Text>
            </View>
          ) : null}
          <View style={styles.totalFinal}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{formatEUR(invoice.totals.total)}</Text>
          </View>
        </View>

        {invoice.paymentMethod ? (
          <View style={styles.paymentBox}>
            <Text style={styles.paymentTitle}>Datos para el pago</Text>
            <Text>Forma de pago: {invoice.paymentMethod}</Text>
          </View>
        ) : null}

        {(exemptionNote || invoice.notes) && (
          <View style={styles.notesBlock}>
            {exemptionNote ? <Text style={styles.notesLine}>{exemptionNote}</Text> : null}
            {invoice.notes ? <Text style={styles.notesLine}>Notas: {invoice.notes}</Text> : null}
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>
            {profile.name} · NIF {profile.nif}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}

export function invoicePdfFilename(invoice: Pick<InvoiceView, "number" | "status">): string {
  if (invoice.status === "draft" || invoice.number === "Borrador") {
    return "Factura-borrador.pdf";
  }
  return `Factura-${invoice.number}.pdf`;
}

export async function renderInvoicePdf(
  invoice: InvoiceView,
  profile: Profile,
): Promise<Uint8Array> {
  const buffer = await renderToBuffer(
    <InvoiceDocument invoice={invoice} profile={profile} />,
  );
  return new Uint8Array(buffer);
}
