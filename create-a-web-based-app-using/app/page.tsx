import Link from "next/link";
import { AlertTriangle, LogIn } from "lucide-react";
import { RecentJobs } from "@/components/recent-jobs";
import { SiteHeader } from "@/components/site-header";
import { UploadDropzone } from "@/components/upload-dropzone";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type Job = Database["public"]["Tables"]["pdf_jobs"]["Row"];

export default async function HomePage() {
  const { userEmail, jobs } = await getDashboardData();
  const signedIn = Boolean(userEmail);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader userEmail={userEmail} />
      <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <section className="space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-normal text-primary">
              Secure PDF conversion
            </p>
            <h1 className="max-w-3xl text-3xl font-semibold tracking-normal sm:text-4xl">
              Turn PDF text into a downloadable Excel transcript.
            </h1>
            <p className="max-w-2xl text-muted-foreground">
              Upload a text-based PDF, convert it on the server, and download an
              Excel workbook with transcript and metadata sheets.
            </p>
          </div>

          {!isSupabaseConfigured ? (
            <Alert variant="destructive">
              <AlertTriangle aria-hidden="true" />
              <AlertTitle>Supabase is not configured</AlertTitle>
              <AlertDescription>
                Add the Supabase environment variables before using the app.
              </AlertDescription>
            </Alert>
          ) : signedIn ? (
            <UploadDropzone />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Sign in required</CardTitle>
                <CardDescription>
                  Your conversion history is stored with your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild>
                  <Link href="/auth">
                    <LogIn aria-hidden="true" />
                    Sign in to upload
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </section>

        <aside>
          <RecentJobs jobs={jobs} />
        </aside>
      </main>
    </div>
  );
}

async function getDashboardData(): Promise<{
  userEmail: string | null;
  jobs: Job[];
}> {
  if (!isSupabaseConfigured) {
    return { userEmail: null, jobs: [] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userEmail: null, jobs: [] };
  }

  const { data } = await supabase
    .from("pdf_jobs")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(8);

  return {
    userEmail: user.email ?? null,
    jobs: data ?? [],
  };
}
