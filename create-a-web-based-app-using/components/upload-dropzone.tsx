"use client";

import { DragEvent, FormEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type UploadState = "idle" | "uploading" | "success" | "error";

export function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [state, setState] = useState<UploadState>("idle");
  const [message, setMessage] = useState<string | null>(null);

  const fileSummary = useMemo(() => {
    if (!file) {
      return null;
    }

    return `${file.name} - ${formatFileSize(file.size)}`;
  }, [file]);

  function handleFiles(files: FileList | null) {
    const nextFile = files?.[0] ?? null;
    setMessage(null);
    setState("idle");

    if (!nextFile) {
      return;
    }

    if (
      nextFile.type !== "application/pdf" &&
      !nextFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setState("error");
      setMessage("Choose a PDF file.");
      return;
    }

    setFile(nextFile);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      setState("error");
      setMessage("Choose a PDF before converting.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setState("uploading");
    setMessage(null);

    try {
      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(errorBody?.error ?? "The PDF could not be converted.");
      }

      const blob = await response.blob();
      const downloadName =
        getDownloadFileName(response.headers.get("content-disposition")) ??
        "pdf-transcript.xlsx";
      downloadBlob(blob, downloadName);

      const warning = response.headers.get("x-app-warning");
      setState("success");
      setMessage(warning ?? "Excel file ready.");
      setFile(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "The PDF could not be converted.",
      );
    }
  }

  function onDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  const isUploading = state === "uploading";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UploadCloud className="size-5 text-primary" aria-hidden="true" />
          Upload PDF
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <label
            htmlFor="pdf"
            onDragOver={onDragOver}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={cn(
              "flex min-h-52 cursor-pointer flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-input bg-muted/40 px-4 py-8 text-center transition-colors",
              isDragging && "border-primary bg-primary/5",
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-md bg-background text-primary shadow-sm">
              <FileText className="size-6" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold">Drop PDF here</span>
            <span className="text-sm text-muted-foreground">
              or select a file from your computer
            </span>
            <input
              ref={inputRef}
              id="pdf"
              name="pdf"
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) => handleFiles(event.target.files)}
            />
          </label>

          {fileSummary ? (
            <div className="flex items-center justify-between gap-3 rounded-md border bg-background p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove file"
                onClick={() => {
                  setFile(null);
                  setState("idle");
                  setMessage(null);
                  if (inputRef.current) {
                    inputRef.current.value = "";
                  }
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
          ) : null}

          {isUploading ? <Progress value={68} /> : null}

          {message ? (
            <Alert variant={state === "error" ? "destructive" : "default"}>
              {state === "success" ? (
                <CheckCircle2 aria-hidden="true" />
              ) : (
                <AlertCircle aria-hidden="true" />
              )}
              <AlertTitle>
                {state === "success" ? "Conversion complete" : "Action needed"}
              </AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" className="w-full" disabled={!file || isUploading}>
            {isUploading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Download aria-hidden="true" />
            )}
            Convert and download
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function getDownloadFileName(contentDisposition: string | null) {
  const match = contentDisposition?.match(/filename="(?<filename>.+)"/);
  return match?.groups?.filename;
}

function downloadBlob(blob: Blob, fileName: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}
