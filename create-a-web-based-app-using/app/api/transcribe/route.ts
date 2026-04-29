import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTranscriptWorkbook, excelFileName } from "@/lib/excel";
import { extractPdfTranscript, PdfTranscriptionError } from "@/lib/pdf";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const configuredMaxUploadMb = Number(process.env.MAX_PDF_UPLOAD_MB ?? "4");
const maxUploadMb =
  Number.isFinite(configuredMaxUploadMb) && configuredMaxUploadMb > 0
    ? configuredMaxUploadMb
    : 4;
const maxUploadBytes = maxUploadMb * 1024 * 1024;

const fileSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0, "Choose a PDF before converting.")
  .refine(
    (file) => file.size <= maxUploadBytes,
    `PDFs must be ${maxUploadMb} MB or smaller.`,
  )
  .refine(
    (file) =>
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"),
    "Only PDF files can be converted.",
  );

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    return jsonError("Supabase is not configured on this deployment.", 500);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonError("Sign in before converting a PDF.", 401);
  }

  let attemptedFile: { name: string; size: number } | null = null;

  try {
    const formData = await request.formData();
    const parsedFile = fileSchema.safeParse(formData.get("file"));

    if (!parsedFile.success) {
      return jsonError(parsedFile.error.issues[0]?.message ?? "Invalid PDF.", 400);
    }

    const file = parsedFile.data;
    attemptedFile = { name: file.name, size: file.size };
    const buffer = Buffer.from(await file.arrayBuffer());
    const transcript = await extractPdfTranscript(buffer);
    const workbook = buildTranscriptWorkbook({
      fileName: file.name,
      fileSize: file.size,
      transcript,
    });

    const { error: insertError } = await supabase.from("pdf_jobs").insert({
      user_id: user.id,
      file_name: file.name,
      file_size: file.size,
      line_count: transcript.lines.length,
      status: "completed",
      error: null,
    });

    const headers = new Headers({
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${excelFileName(file.name)}"`,
      "Cache-Control": "no-store",
      "X-Transcript-Lines": String(transcript.lines.length),
    });

    if (insertError) {
      headers.set(
        "X-App-Warning",
        "The Excel file was created, but the database record could not be saved.",
      );
    }

    return new Response(new Uint8Array(workbook), {
      status: 200,
      headers,
    });
  } catch (error) {
    await recordFailedJob(supabase, user.id, error, attemptedFile);

    if (error instanceof PdfTranscriptionError) {
      return jsonError(error.message, 422);
    }

    return jsonError("The PDF could not be converted. Try another file.", 500);
  }
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function recordFailedJob(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  error: unknown,
  attemptedFile: { name: string; size: number } | null,
) {
  const message = error instanceof Error ? error.message : "Unknown conversion error";

  try {
    await supabase.from("pdf_jobs").insert({
      user_id: userId,
      file_name: attemptedFile?.name ?? "unknown.pdf",
      file_size: attemptedFile?.size ?? 0,
      line_count: 0,
      status: "failed",
      error: message,
    });
  } catch {
    // Do not mask the conversion error with a history-writing failure.
  }
}
