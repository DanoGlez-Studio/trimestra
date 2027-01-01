import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { renderContract, type ContractValues } from "@/lib/contracts/fields";

export interface ContractPdfData {
  heading: string;
  body: string;
  values: ContractValues;
  /** Names under the two signature lines: the freelancer and the client. */
  signers: [string, string];
}

const MUTED = "#4B5563";

/** Helvetica is built into every PDF reader, and unlike Times it spaces the euro sign well. */
const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10.5,
    lineHeight: 1.55,
    color: "#111827",
    paddingTop: 60,
    paddingHorizontal: 64,
    paddingBottom: 72,
  },
  heading: { fontFamily: "Helvetica-Bold", fontSize: 13, textAlign: "center", letterSpacing: 0.6, marginBottom: 22 },
  paragraph: { marginBottom: 10, textAlign: "justify" },
  bold: { fontFamily: "Helvetica-Bold" },
  signatures: { flexDirection: "row", gap: 40, marginTop: 34 },
  signature: { flex: 1 },
  signatureSpace: { height: 64, borderBottomWidth: 1, borderBottomColor: "#111827", marginBottom: 6 },
  footer: {
    position: "absolute",
    left: 64,
    right: 64,
    bottom: 32,
    fontSize: 9,
    color: MUTED,
    textAlign: "right",
  },
});

/** `Contrato-Panaderia-Las-Mercedes.pdf`: safe in a header and on any disk. */
export function contractPdfFilename(clientName: string): string {
  const slug = clientName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `Contrato${slug ? `-${slug}` : ""}.pdf`;
}

export async function renderContractPdf(data: ContractPdfData): Promise<Uint8Array> {
  const paragraphs = renderContract(data.body, data.values);
  const buffer = await renderToBuffer(
    <Document title={data.heading} author={data.signers[0]} language="es">
      <Page size="A4" style={styles.page}>
        <Text style={styles.heading}>{data.heading.toLocaleUpperCase("es")}</Text>
        {paragraphs.map((segments, index) => (
          <Text key={index} style={styles.paragraph}>
            {segments.map((segment, position) => (
              <Text key={position} style={segment.bold ? styles.bold : undefined}>
                {segment.text}
              </Text>
            ))}
          </Text>
        ))}
        <View style={styles.signatures} wrap={false}>
          {data.signers.map((name, index) => (
            <View key={index} style={styles.signature}>
              <View style={styles.signatureSpace} />
              <Text>{name}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.footer} fixed render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
      </Page>
    </Document>,
  );
  return new Uint8Array(buffer);
}
