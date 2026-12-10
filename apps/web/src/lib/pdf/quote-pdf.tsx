import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { computeInvoiceTotals, findRate, formatDate, formatEUR } from "@trimestra/core";
import type { Client, Profile, Quote } from "@/lib/data/types";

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

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}

function QuoteDocument({
  quote,
  client,
  profile,
}: {
  quote: Quote;
  client: Client;
  profile: Profile;
}) {
  const taxRate = findRate(profile.region, quote.taxRateId);
  const totals = computeInvoiceTotals({
    lines: quote.lines,
    taxPercent: taxRate.percent,
    irpfPercent: quote.irpfPercent,
  });
  const number = quote.number || "Borrador";
  const exemptionNote = taxRate.exemptionNote;
  const issuerContact = [profile.phone, profile.email].filter(Boolean).join(" · ");

  return (
    <Document title={`Presupuesto ${number}`} author={profile.name} language="es">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.logo}>Logo del titular</Text>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>PRESUPUESTO</Text>
            <Text style={styles.number}>{number}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Fecha</Text>
            <Text style={styles.metaValue}>{formatDate(quote.date)}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Válido hasta</Text>
            <Text style={styles.metaValue}>{formatDate(quote.validUntil)}</Text>
          </View>
          <View style={styles.metaCell} />
        </View>

        <View style={styles.parties}>
          <View style={styles.party}>
            <Text style={styles.partyLabel}>DE</Text>
            <Text style={styles.partyName}>{profile.name}</Text>
            <Text style={styles.partyLine}>NIF {profile.nif}</Text>
            <Text style={styles.partyLine}>{profile.address}</Text>
            {issuerContact ? <Text style={styles.partyLine}>{issuerContact}</Text> : null}
          </View>
          <View style={styles.party}>
            <Text style={styles.partyLabel}>PARA</Text>
            <Text style={styles.partyName}>{client.name}</Text>
            <Text style={styles.partyLine}>NIF {client.nif}</Text>
            <Text style={styles.partyLine}>{client.address}</Text>
            {client.email ? <Text style={styles.partyLine}>{client.email}</Text> : null}
          </View>
        </View>

        <View>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDesc]}>Concepto</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>Cant.</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>Precio</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Total</Text>
          </View>
          {quote.lines.map((line, index) => (
            <View key={`${line.description}-${index}`} style={styles.tableRow} wrap={false}>
              <Text style={styles.colDesc}>{line.description}</Text>
              <Text style={styles.colQty}>{line.quantity}</Text>
              <Text style={styles.colPrice}>{formatEUR(line.unitPrice)}</Text>
              <Text style={styles.colTotal}>{formatEUR(totals.lineTotals[index] ?? 0)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalsRow}>
            <Text>Base imponible</Text>
            <Text>{formatEUR(totals.base)}</Text>
          </View>
          <View style={styles.totalsRow}>
            <Text>{taxRate.label}</Text>
            <Text>{formatEUR(totals.tax)}</Text>
          </View>
          {quote.irpfPercent > 0 ? (
            <View style={[styles.totalsRow, styles.totalsMuted]}>
              <Text>IRPF {formatPercent(quote.irpfPercent)} %</Text>
              <Text>-{formatEUR(totals.irpf)}</Text>
            </View>
          ) : null}
          <View style={styles.totalFinal}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{formatEUR(totals.total)}</Text>
          </View>
        </View>

        {exemptionNote ? (
          <View style={styles.notesBlock}>
            <Text style={styles.notesLine}>{exemptionNote}</Text>
          </View>
        ) : null}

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

export function quotePdfFilename(quote: Pick<Quote, "number">): string {
  const number = quote.number || "borrador";
  return `Presupuesto-${number}.pdf`;
}

export async function renderQuotePdf(
  quote: Quote,
  client: Client,
  profile: Profile,
): Promise<Uint8Array> {
  const buffer = await renderToBuffer(
    <QuoteDocument quote={quote} client={client} profile={profile} />,
  );
  return new Uint8Array(buffer);
}
