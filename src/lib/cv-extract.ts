import { readFile } from "fs/promises";
import path from "path";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

const MAX_TEXT_LENGTH = 200_000;

/**
 * Extract plain text from a CV file (PDF or DOCX).
 * Returns trimmed text or throws on unsupported type / read error.
 */
export async function extractTextFromCv(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();
  const buffer = await readFile(filePath);

  if (ext === ".pdf") {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText({});
      const text = (result as { text?: string }).text ?? "";
      await parser.destroy();
      return truncateAndTrim(text);
    } catch (e) {
      await parser.destroy().catch(() => {});
      throw e;
    }
  }

  if (ext === ".docx" || ext === ".doc") {
    const result = await mammoth.extractRawText({ buffer });
    return truncateAndTrim(result.value);
  }

  throw new Error(`Unsupported CV format: ${ext}. Use PDF or DOCX.`);
}

function truncateAndTrim(s: string): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= MAX_TEXT_LENGTH) return t;
  return t.slice(0, MAX_TEXT_LENGTH);
}
