import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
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

export default function AuthPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft aria-hidden="true" />
            Back
          </Link>
        </Button>

        {!isSupabaseConfigured ? (
          <Alert variant="destructive">
            <AlertTriangle aria-hidden="true" />
            <AlertTitle>Supabase is not configured</AlertTitle>
            <AlertDescription>
              Add the public Supabase URL and anon key before signing in.
            </AlertDescription>
          </Alert>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>
              Use an account with access to this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isSupabaseConfigured ? (
              <AuthForm />
            ) : (
              <p className="text-sm text-muted-foreground">
                Configure Supabase to enable authentication.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
