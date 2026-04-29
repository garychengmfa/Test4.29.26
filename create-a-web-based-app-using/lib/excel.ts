import * as XLSX from "xlsx";
import type { PdfTranscript } from "@/lib/pdf";

type BuildWorkbookInput = {
  fileName: string;
  fileSize: number;
  transcript: PdfTranscript;
};

export function buildTranscriptWorkbook({
  fileName,
  fileSize,
  transcript,
}: BuildWorkbookInput): Buffer {
  const workbook = XLSX.utils.book_new();
  const transcriptRows = transcript.lines.map((line, index) => ({
    Line: index + 1,
    Text: line,
  }));

  const transcriptSheet = XLSX.utils.json_to_sheet(transcriptRows);
  transcriptSheet["!cols"] = [{ wch: 10 }, { wch: 120 }];
  XLSX.utils.book_append_sheet(workbook, transcriptSheet, "Transcript");

  const metadataRows = [
    { Field: "File name", Value: fileName },
    { Field: "File size bytes", Value: fileSize },
    { Field: "Page count", Value: transcript.pageCount },
    { Field: "Line count", Value: transcript.lines.length },
    { Field: "Generated at", Value: new Date().toISOString() },
    ...Object.entries(transcript.metadata).map(([key, value]) => ({
      Field: `PDF ${key}`,
      Value: stringifyMetadataValue(value),
    })),
  ];

  const metadataSheet = XLSX.utils.json_to_sheet(metadataRows);
  metadataSheet["!cols"] = [{ wch: 28 }, { wch: 90 }];
  XLSX.utils.book_append_sheet(workbook, metadataSheet, "Metadata");

  return XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
    compression: true,
  }) as Buffer;
}

export function excelFileName(pdfFileName: string) {
  const baseName = pdfFileName.replace(/\.pdf$/i, "") || "transcript";
  const safeName = baseName
    .replace(/[^a-z0-9-_ ]/gi, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();

  return `${safeName || "transcript"}-transcript.xlsx`;
}

function stringifyMetadataValue(value: unknown) {
  if (value == null) {
    return "";
  }

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  return JSON.stringify(value);
}
