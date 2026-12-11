import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatDate, formatEUR, type InvoiceLine, type InvoiceTotals } from "@trimestra/core";
import type { ComponentProps, ReactNode } from "react";
import type { Client, Profile } from "@/lib/data/types";
import { enforceLegalFields, formatQuantity, readableOn, type DocumentKind, type DocumentTemplate } from "./template";

/** Everything a layout prints, the same for invoices and quotes. */
export interface DocumentData {
  kind: DocumentKind;
  number: string;
  date: string;
  /** Due date or "valid until"; null when there is none. */
  deadline: string | null;
  profile: Profile;
  client: Client;
  lines: InvoiceLine[];
  totals: InvoiceTotals;
  taxLabel: string;
  irpfPercent: number;
  paymentMethod: string;
  /** Legal text of the tax rate. Always printed. */
  exemptionNote?: string;
  notes?: string;
}

interface LayoutProps {
  data: DocumentData;
  template: DocumentTemplate;
  logo: string | null;
}

/** Fonts built into every PDF reader: nothing to download or embed. */
const FONTS = {
  sans: { regular: "Helvetica", bold: "Helvetica-Bold" },
  serif: { regular: "Times-Roman", bold: "Times-Bold" },
  mono: { regular: "Courier", bold: "Courier-Bold" },
} as const;

const WORDS = {
  invoice: { document: "Factura", issuer: "EMISOR", client: "CLIENTE", date: "Fecha de emisión", deadline: "Vencimiento" },
  quote: { document: "Presupuesto", issuer: "DE", client: "PARA", date: "Fecha", deadline: "Válido hasta" },
} as const;

const MUTED = "#4B5563";

function formatPercent(value: number): string {
  return String(value).replace(".", ",");
}

const contactOf = (profile: Profile) => [profile.phone, profile.email].filter(Boolean).join(" · ");

function Footer({ data, template }: Omit<LayoutProps, "logo">) {
  const { profile } = data;
  const fiscal = template.show.issuerFiscal && profile.nif ? ` · NIF ${profile.nif}` : "";
  return (
    <View style={shared.footer} fixed>
      <Text>
        {profile.name}
        {fiscal}
      </Text>
      <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
    </View>
  );
}

const shared = StyleSheet.create({
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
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
    color: MUTED,
  },
});

/* ------------------------------- Modern ------------------------------ */

const modern = StyleSheet.create({
  page: { fontSize: 10, color: "#111827", paddingTop: 42, paddingHorizontal: 45, paddingBottom: 64, borderTopWidth: 6 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 },
  logo: { maxWidth: 180, height: 56, objectFit: "contain", objectPosition: "left top" },
  title: { fontSize: 22, letterSpacing: 0.8, textAlign: "right" },
  number: { fontFamily: "Courier", fontSize: 12, marginTop: 4, textAlign: "right" },
  meta: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#D1D5DB",
    paddingVertical: 10,
    marginBottom: 18,
  },
  metaLabel: { fontSize: 9, color: MUTED, marginBottom: 2 },
  parties: { flexDirection: "row", gap: 24, marginBottom: 18 },
  partyLabel: { fontSize: 9, letterSpacing: 0.8, marginBottom: 2 },
  partyName: { fontSize: 11, marginBottom: 2 },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1.5,
    borderBottomColor: "#111827",
    paddingBottom: 6,
    fontSize: 9,
    color: MUTED,
  },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#E5E7EB", paddingVertical: 8 },
  description: { flex: 1, paddingRight: 8 },
  quantity: { width: 62, textAlign: "right" },
  amount: { width: 82, textAlign: "right" },
  totals: { marginTop: 14, marginLeft: "auto", width: 240 },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTopWidth: 1.5,
    borderTopColor: "#111827",
    paddingTop: 8,
    marginTop: 4,
  },
  payment: { marginTop: 16, backgroundColor: "#F3F4F6", paddingVertical: 10, paddingHorizontal: 12 },
  notes: { marginTop: 18, fontSize: 9, color: MUTED, gap: 4 },
});

function ModernLayout({ data, template, logo }: LayoutProps) {
  const { profile, client, totals } = data;
  const { show, labels } = template;
  const words = WORDS[data.kind];
  const font = FONTS[template.font];
  const bold = { fontFamily: font.bold };
  // A very light accent would be invisible as text on white.
  const accentText = { color: readableOn(template.accent) === "#FFFFFF" ? template.accent : "#111827" };
  const withPayment = show.payment && Boolean(data.paymentMethod);

  return (
    <Page size="A4" style={[modern.page, { fontFamily: font.regular, borderTopColor: template.accent }]}>
      <View style={modern.header}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- a PDF image, not an <img> */}
        {show.logo && logo ? <Image src={logo} style={modern.logo} /> : <View />}
        <View>
          <Text style={[modern.title, bold]}>{template.title}</Text>
          <Text style={modern.number}>N.º {data.number}</Text>
        </View>
      </View>

      <View style={modern.meta}>
        <ModernMeta label={words.date} value={formatDate(data.date)} bold={font.bold} />
        {show.deadline ? (
          <ModernMeta label={words.deadline} value={data.deadline ? formatDate(data.deadline) : "—"} bold={font.bold} />
        ) : null}
        {withPayment ? <ModernMeta label="Forma de pago" value={data.paymentMethod} bold={font.bold} /> : null}
      </View>

      <View style={modern.parties}>
        <View style={{ flex: 1 }}>
          <Text style={[modern.partyLabel, bold, accentText]}>{words.issuer}</Text>
          <Text style={[modern.partyName, bold]}>{profile.name}</Text>
          {show.issuerFiscal && profile.nif ? <Text>NIF {profile.nif}</Text> : null}
          {show.issuerFiscal && profile.address ? <Text>{profile.address}</Text> : null}
          {show.contact && contactOf(profile) ? <Text>{contactOf(profile)}</Text> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[modern.partyLabel, bold, accentText]}>{words.client}</Text>
          <Text style={[modern.partyName, bold]}>{client.name}</Text>
          {client.nif ? <Text>NIF {client.nif}</Text> : null}
          {client.address ? <Text>{client.address}</Text> : null}
          {client.email ? <Text>{client.email}</Text> : null}
        </View>
      </View>

      <View style={[modern.tableHeader, bold]} fixed>
        <Text style={modern.description}>{labels.description}</Text>
        <Text style={modern.quantity}>{labels.quantity}</Text>
        <Text style={modern.amount}>{labels.price}</Text>
        <Text style={modern.amount}>{labels.total}</Text>
      </View>
      {data.lines.map((line, index) => (
        <View key={index} style={modern.tableRow} wrap={false}>
          <Text style={modern.description}>{line.description}</Text>
          <Text style={modern.quantity}>{formatQuantity(line.quantity, template.quantityFormat)}</Text>
          <Text style={modern.amount}>{formatEUR(line.unitPrice)}</Text>
          <Text style={modern.amount}>{formatEUR(totals.lineTotals[index] ?? 0)}</Text>
        </View>
      ))}

      <View style={modern.totals} wrap={false}>
        <TotalsRows data={data} gap={5} />
        <View style={modern.grandTotal}>
          <Text style={[bold, { fontSize: 11, flex: 1, paddingRight: 8 }]}>{labels.grandTotal}</Text>
          <Text style={[bold, { fontSize: 18 }]}>{formatEUR(totals.total)}</Text>
        </View>
        {template.totalNote ? (
          <Text style={{ textAlign: "right", fontSize: 9, color: MUTED, marginTop: 4 }}>{template.totalNote}</Text>
        ) : null}
      </View>

      {withPayment ? (
        <View style={modern.payment} wrap={false}>
          <Text style={[bold, { marginBottom: 3 }]}>Datos para el pago</Text>
          <Text>Forma de pago: {data.paymentMethod}</Text>
        </View>
      ) : null}

      <ClosingNotes data={data} template={template} />
      <Footer data={data} template={template} />
    </Page>
  );
}

function ModernMeta({ label, value, bold }: { label: string; value: string; bold: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={modern.metaLabel}>{label}</Text>
      <Text style={{ fontFamily: bold }}>{value}</Text>
    </View>
  );
}

/* ------------------------------- Classic ----------------------------- */

const LINE = "#B7B7B7";

const classic = StyleSheet.create({
  page: { fontSize: 9, color: "#000000", paddingTop: 44, paddingHorizontal: 45, paddingBottom: 64 },
  box: { borderWidth: 1.5, borderColor: LINE },
  cell: { paddingHorizontal: 5, paddingVertical: 3 },
  logo: { width: 104, height: 104, objectFit: "contain", objectPosition: "left top" },
  right: { width: 230 },
  tableHeader: { flexDirection: "row", borderWidth: 1.5, borderColor: LINE, fontSize: 10, textAlign: "center" },
  // The table keeps its size with few lines, like a printed form, and grows with more.
  tableBody: { borderWidth: 1.5, borderTopWidth: 0, borderColor: LINE, minHeight: 290 },
  description: { flex: 1 },
  quantity: { width: 62, borderLeftWidth: 1, borderLeftColor: LINE },
  amount: { width: 84, borderLeftWidth: 1, borderLeftColor: LINE },
});

function ClassicLayout({ data, template, logo }: LayoutProps) {
  const { profile, client, totals } = data;
  const { show, labels } = template;
  const words = WORDS[data.kind];
  const font = FONTS[template.font];
  const bold = { fontFamily: font.bold };
  const filled = { ...bold, backgroundColor: template.accent, color: readableOn(template.accent) };

  return (
    <Page size="A4" style={[classic.page, { fontFamily: font.regular }]}>
      <View style={[shared.between, { alignItems: "flex-start" }]}>
        <View style={{ flex: 1, paddingRight: 24 }}>
          {show.logo && logo ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- a PDF image, not an <img>
            <Image src={logo} style={[classic.logo, { marginBottom: 10 }]} />
          ) : null}
          <Text style={[bold, { fontSize: 10, marginBottom: 2 }]}>{profile.name}</Text>
          {show.issuerFiscal && profile.nif ? <Text>NIF {profile.nif}</Text> : null}
          {show.issuerFiscal && profile.address ? <Text>{profile.address}</Text> : null}
          {show.contact && (profile.phone || profile.email) ? (
            <View style={[classic.box, { marginTop: 10, alignSelf: "flex-start", minWidth: 170 }]}>
              {profile.phone ? <ClassicPair label="Tel." value={profile.phone} /> : null}
              {profile.email ? <ClassicPair label="Email" value={profile.email} /> : null}
            </View>
          ) : null}
        </View>

        <View style={classic.right}>
          <View style={[classic.box, shared.row, { marginTop: 14, marginBottom: 16, fontSize: 12 }]}>
            <Text style={[classic.cell, filled, { flex: 1, textAlign: "center" }]}>{template.title}</Text>
            <Text style={[classic.cell, { width: 92, textAlign: "center", fontSize: 10, paddingTop: 5 }]}>{data.number}</Text>
          </View>
          <View style={[classic.box, { marginBottom: 14 }]}>
            <View style={shared.row}>
              <Text style={[classic.cell, bold, { flex: 1 }]}>{client.name}</Text>
              {client.nif ? (
                <View style={{ width: 92 }}>
                  <Text style={[classic.cell, filled, { textAlign: "center" }]}>NIF</Text>
                  <Text style={[classic.cell, { textAlign: "center" }]}>{client.nif}</Text>
                </View>
              ) : null}
            </View>
            {client.address ? <Text style={classic.cell}>{client.address}</Text> : null}
          </View>
          <View style={[shared.row, { justifyContent: "flex-end", gap: 8 }]}>
            <ClassicDate label="Fecha" value={formatDate(data.date)} filled={filled} />
            {show.deadline && data.deadline ? (
              <ClassicDate label={words.deadline} value={formatDate(data.deadline)} filled={filled} />
            ) : null}
          </View>
        </View>
      </View>

      <View style={[classic.tableHeader, filled, { marginTop: 24 }]} fixed>
        <Text style={[classic.cell, classic.description]}>{labels.description}</Text>
        <Text style={[classic.cell, classic.quantity]}>{labels.quantity}</Text>
        <Text style={[classic.cell, classic.amount]}>{labels.price}</Text>
        <Text style={[classic.cell, classic.amount]}>{labels.total}</Text>
      </View>
      <View style={classic.tableBody}>
        {data.lines.map((line, index) => (
          <View key={index} style={shared.row} wrap={false}>
            <Text style={[classic.cell, classic.description]}>{line.description}</Text>
            <Text style={[classic.cell, classic.quantity, { textAlign: "center" }]}>
              {formatQuantity(line.quantity, template.quantityFormat)}
            </Text>
            <Text style={[classic.cell, classic.amount, { textAlign: "right" }]}>{formatEUR(line.unitPrice)}</Text>
            <Text style={[classic.cell, classic.amount, { textAlign: "right" }]}>
              {formatEUR(totals.lineTotals[index] ?? 0)}
            </Text>
          </View>
        ))}
        {/* Carries the column rules down to the end of the box. */}
        <View style={[shared.row, { flexGrow: 1 }]}>
          <View style={classic.description} />
          <View style={classic.quantity} />
          <View style={classic.amount} />
          <View style={classic.amount} />
        </View>
      </View>

      <View style={[shared.between, { marginTop: 12, alignItems: "flex-start" }]} wrap={false}>
        {show.payment && data.paymentMethod ? (
          <View style={[classic.box, { minWidth: 110, maxWidth: 220 }]}>
            <Text style={[classic.cell, filled]}>Forma de pago</Text>
            <Text style={classic.cell}>{data.paymentMethod}</Text>
          </View>
        ) : (
          <View />
        )}
        <View style={classic.right}>
          <View style={{ paddingHorizontal: 5 }}>
            <TotalsRows data={data} gap={4} />
          </View>
          <View style={[classic.box, shared.row, { marginTop: 8, fontSize: 11 }]}>
            <Text style={[classic.cell, filled, { flex: 1 }]}>{labels.grandTotal}</Text>
            <Text style={[classic.cell, bold, { width: 92, textAlign: "right" }]}>{formatEUR(totals.total)}</Text>
          </View>
          {template.totalNote ? <Text style={{ textAlign: "right", marginTop: 4 }}>{template.totalNote}</Text> : null}
        </View>
      </View>

      <ClosingNotes data={data} template={template} />
      <Footer data={data} template={template} />
    </Page>
  );
}

function ClassicPair({ label, value }: { label: string; value: string }) {
  return (
    <View style={[shared.between, classic.cell, { gap: 14 }]}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

function ClassicDate({ label, value, filled }: { label: string; value: string; filled: ComponentProps<typeof View>["style"] }) {
  return (
    <View style={[classic.box, { width: 92, textAlign: "center" }]}>
      <Text style={[classic.cell, filled]}>{label}</Text>
      <Text style={classic.cell}>{value}</Text>
    </View>
  );
}

/* ------------------------------- Shared ------------------------------ */

/** Base, tax and withholding. Never optional: the customer must be able to check the total. */
function TotalsRows({ data, gap }: { data: DocumentData; gap: number }) {
  const { totals } = data;
  return (
    <>
      <View style={[shared.between, { marginBottom: gap }]}>
        <Text>Base imponible</Text>
        <Text>{formatEUR(totals.base)}</Text>
      </View>
      <View style={[shared.between, { marginBottom: gap }]}>
        <Text>{data.taxLabel}</Text>
        <Text>{formatEUR(totals.tax)}</Text>
      </View>
      {data.irpfPercent > 0 ? (
        <View style={[shared.between, { marginBottom: gap, color: MUTED }]}>
          <Text>IRPF {formatPercent(data.irpfPercent)} %</Text>
          <Text>-{formatEUR(totals.irpf)}</Text>
        </View>
      ) : null}
    </>
  );
}

function ClosingNotes({ data, template }: { data: DocumentData; template: DocumentTemplate }): ReactNode {
  const notes = [data.exemptionNote, data.notes ? `Notas: ${data.notes}` : "", template.footer].filter(Boolean);
  if (notes.length === 0) return null;
  return (
    <View style={modern.notes}>
      {notes.map((note, index) => (
        <Text key={index}>{note}</Text>
      ))}
    </View>
  );
}

export async function renderDocumentPdf(
  data: DocumentData,
  template: DocumentTemplate,
  logo: string | null,
): Promise<Uint8Array> {
  const Layout = template.layout === "classic" ? ClassicLayout : ModernLayout;
  const buffer = await renderToBuffer(
    <Document title={`${WORDS[data.kind].document} ${data.number}`} author={data.profile.name} language="es">
      <Layout data={data} template={enforceLegalFields(data.kind, template)} logo={logo} />
    </Document>,
  );
  return new Uint8Array(buffer);
}
