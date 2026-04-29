import pdfParse from "pdf-parse";

export type PdfTranscript = {
  text: string;
  lines: string[];
  pageCount: number;
  metadata: Record<string, unknown>;
};

export class PdfTranscriptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfTranscriptionError";
  }
}

export async function extractPdfTranscript(buffer: Buffer): Promise<PdfTranscript> {
  const parsed = await pdfParse(buffer);
  const text = cleanText(parsed.text);
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!text || lines.length === 0) {
    throw new PdfTranscriptionError(
      "No extractable text was found. The PDF may be scanned or image-only.",
    );
  }

  return {
    text,
    lines,
    pageCount: parsed.numpages,
    metadata: parsed.info ?? {},
  };
}

function cleanText(text: string) {
  return text
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
