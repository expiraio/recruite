import { readFile } from "fs/promises";
import path from "path";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  headerLogo: { width: 80, height: 40, objectFit: "contain" },
  title: { fontSize: 16, marginBottom: 8, fontFamily: "Helvetica-Bold" },
  meta: { fontSize: 9, color: "#666", marginBottom: 24 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  cell: { flex: 1 },
  cellRight: { flex: 1, textAlign: "right" },
  table: { marginTop: 8 },
  tableHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#ccc", paddingVertical: 6, fontFamily: "Helvetica-Bold" },
  tableRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#eee", paddingVertical: 4 },
  totalBlock: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#333" },
  totalLine: { flexDirection: "row", justifyContent: "flex-end", marginBottom: 4 },
  totalLast: { flexDirection: "row", justifyContent: "flex-end", fontFamily: "Helvetica-Bold", fontSize: 12, marginTop: 4 },
  vatSummaryTable: { marginTop: 8, marginBottom: 8 },
  vatSummaryRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#eee", paddingVertical: 3 },
});

export type LineItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  unit?: string;
  discountPercent?: number;
  taxRatePercent?: number;
};

export type DevisForPdf = {
  reference: string;
  clientName: string;
  clientCompany: string | null;
  clientEmail: string | null;
  subject: string | null;
  totalHtCents: number | null;
  totalTvaCents: number | null;
  totalCents: number;
  currency: string;
  validUntil: Date | null;
  issueDate: Date | null;
  globalDiscountPercent: number | null;
  paymentTerms: string | null;
  note: string | null;
  lineItems: unknown;
};

export type ProfileForPdf = {
  company?: { logoUrl?: string | null } | null;
};

async function getLogoDataUri(profile: ProfileForPdf): Promise<string | null> {
  const logoUrl = profile.company?.logoUrl;
  if (!logoUrl || typeof logoUrl !== "string") return null;
  if (logoUrl.startsWith("/")) {
    try {
      const fullPath = path.join(process.cwd(), "public", logoUrl);
      const buf = await readFile(fullPath);
      const ext = path.extname(logoUrl).toLowerCase().slice(1) || "png";
      const mime = ext === "jpg" || ext === "jpeg" ? "jpeg" : ext === "webp" ? "webp" : "png";
      return `data:image/${mime};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }
  if (logoUrl.startsWith("http://") || logoUrl.startsWith("https://")) {
    try {
      const res = await fetch(logoUrl);
      if (!res.ok) return null;
      const arrayBuffer = await res.arrayBuffer();
      const buf = Buffer.from(arrayBuffer);
      const contentType = res.headers.get("content-type") || "";
      const mime = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpeg";
      return `data:image/${mime};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Generate the devis PDF as a Buffer. Used by GET /pdf and by send-email (attachment).
 */
export async function generateDevisPdfBuffer(
  devis: DevisForPdf,
  profile: ProfileForPdf
): Promise<Buffer> {
  const lines = (Array.isArray(devis.lineItems) ? devis.lineItems : []) as LineItem[];
  const totalHt = devis.totalHtCents ?? devis.totalCents;
  const totalTva = devis.totalTvaCents ?? 0;
  const totalTtc = devis.totalCents;
  const formatCents = (c: number) => (c / 100).toFixed(2).replace(".", ",") + " €";

  const vatByRate = new Map<number, { baseHtCents: number; tvaCents: number }>();
  for (const li of lines) {
    const rate = li.taxRatePercent ?? 20;
    const ht = li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100);
    const tva = ht * (rate / 100);
    const existing = vatByRate.get(rate) ?? { baseHtCents: 0, tvaCents: 0 };
    vatByRate.set(rate, {
      baseHtCents: existing.baseHtCents + Math.round(ht),
      tvaCents: existing.tvaCents + Math.round(tva),
    });
  }
  const vatSummaryRows = Array.from(vatByRate.entries())
    .map(([rate, { baseHtCents, tvaCents }]) => ({ rate, baseHtCents, tvaCents }))
    .sort((a, b) => b.rate - a.rate);

  const globalDiscountPercent = devis.globalDiscountPercent != null ? Number(devis.globalDiscountPercent) : 0;
  const totalHtBeforeGlobalDiscount = lines.reduce((sum, li) => {
    const ht = li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100);
    return sum + Math.round(ht);
  }, 0);
  const globalDiscountCents = globalDiscountPercent > 0 ? Math.round(totalHtBeforeGlobalDiscount * (globalDiscountPercent / 100)) : 0;

  const logoDataUri = await getLogoDataUri(profile);

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {logoDataUri ? (
            <Image src={logoDataUri} style={styles.headerLogo} />
          ) : (
            <View style={{ width: 80 }} />
          )}
          <Text style={styles.title}>Devis {devis.reference}</Text>
        </View>
        <View style={styles.meta}>
          <Text>
            Émis le : {devis.issueDate ? new Date(devis.issueDate).toLocaleDateString("fr-FR") : "—"}
            {"  ·  "}
            Valide jusqu&apos;au : {devis.validUntil ? new Date(devis.validUntil).toLocaleDateString("fr-FR") : "—"}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Destinataire</Text>
          <Text>{devis.clientName}</Text>
          {devis.clientCompany ? <Text>{devis.clientCompany}</Text> : null}
          {devis.clientEmail ? <Text>{devis.clientEmail}</Text> : null}
        </View>

        {devis.subject ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Objet</Text>
            <Text>{devis.subject}</Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détail des prestations</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.cell, { flex: 2 }]}>Description</Text>
              <Text style={styles.cellRight}>Qté</Text>
              <Text style={styles.cellRight}>Unité</Text>
              <Text style={styles.cellRight}>P.U. HT</Text>
              <Text style={styles.cellRight}>Remise %</Text>
              <Text style={styles.cellRight}>TVA %</Text>
              <Text style={styles.cellRight}>Total TTC</Text>
            </View>
            {lines.map((li, i) => {
              const ht = li.quantity * li.unitPriceCents * (1 - (li.discountPercent ?? 0) / 100);
              const tva = ht * ((li.taxRatePercent ?? 20) / 100);
              const ttc = Math.round(ht + tva);
              return (
                <View key={i} style={styles.tableRow}>
                  <Text style={[styles.cell, { flex: 2 }]}>{li.description}</Text>
                  <Text style={styles.cellRight}>{Number(li.quantity)}</Text>
                  <Text style={styles.cellRight}>{li.unit ?? "unité"}</Text>
                  <Text style={styles.cellRight}>{formatCents(li.unitPriceCents)}</Text>
                  <Text style={styles.cellRight}>{(li.discountPercent ?? 0)} %</Text>
                  <Text style={styles.cellRight}>{li.taxRatePercent ?? 20} %</Text>
                  <Text style={styles.cellRight}>{formatCents(ttc)}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {vatSummaryRows.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Synthèse par taux de TVA</Text>
            <View style={styles.vatSummaryTable}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={styles.cell}>Taux</Text>
                <Text style={styles.cellRight}>Base HT</Text>
                <Text style={styles.cellRight}>TVA</Text>
              </View>
              {vatSummaryRows.map((row, i) => (
                <View key={i} style={styles.vatSummaryRow}>
                  <Text style={styles.cell}>{row.rate} %</Text>
                  <Text style={styles.cellRight}>{formatCents(row.baseHtCents)}</Text>
                  <Text style={styles.cellRight}>{formatCents(row.tvaCents)}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.totalBlock}>
          {devis.totalHtCents != null && devis.totalTvaCents != null ? (
            <>
              {globalDiscountPercent > 0 ? (
                <>
                  <View style={styles.totalLine}>
                    <Text>Total HT (avant remise) : {formatCents(totalHtBeforeGlobalDiscount)}</Text>
                  </View>
                  <View style={styles.totalLine}>
                    <Text>Remise globale {globalDiscountPercent} % : -{formatCents(globalDiscountCents)}</Text>
                  </View>
                </>
              ) : null}
              <View style={styles.totalLine}>
                <Text>Total HT : {formatCents(totalHt)}</Text>
              </View>
              <View style={styles.totalLine}>
                <Text>TVA : {formatCents(totalTva)}</Text>
              </View>
            </>
          ) : null}
          <View style={styles.totalLast}>
            <Text>Total TTC : {formatCents(totalTtc)} {devis.currency}</Text>
          </View>
        </View>

        {devis.paymentTerms ? (
          <View style={[styles.section, { marginTop: 20 }]}>
            <Text style={styles.sectionTitle}>Conditions de paiement</Text>
            <Text>{devis.paymentTerms}</Text>
          </View>
        ) : null}

        {devis.note ? (
          <View style={[styles.section, { marginTop: 16 }]}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text>{devis.note}</Text>
          </View>
        ) : null}

        <View style={[styles.section, { marginTop: 24, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: "#ccc" }]}>
          <Text style={[styles.meta, { marginBottom: 0, fontSize: 8 }]}>
            Document établi à titre de devis. Non contractuel jusqu&apos;à acceptation et signature par le client.
          </Text>
        </View>
      </Page>
    </Document>
  );

  const buffer = await renderToBuffer(doc);
  return Buffer.from(buffer);
}
