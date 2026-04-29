"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, LogIn, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/client";

type AuthAction = "sign-in" | "sign-up" | "magic-link";

export function AuthForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingAction, setLoadingAction] = useState<AuthAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleAuth(action: AuthAction) {
    setError(null);
    setMessage(null);
    setLoadingAction(action);

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback`;

    const result =
      action === "sign-in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : action === "sign-up"
          ? await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: redirectTo },
            })
          : await supabase.auth.signInWithOtp({
              email,
              options: { emailRedirectTo: redirectTo },
            });

    setLoadingAction(null);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    if (action === "magic-link") {
      setMessage("Check your email for a sign-in link.");
      return;
    }

    if (action === "sign-up" && !result.data.session) {
      setMessage("Check your email to finish creating the account.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  const isBusy = loadingAction !== null;

  return (
    <div className="space-y-4">
      {error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Authentication error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {message ? (
        <Alert>
          <Mail aria-hidden="true" />
          <AlertTitle>Email sent</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@example.com"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          type="button"
          onClick={() => handleAuth("sign-in")}
          disabled={isBusy || !email || !password}
        >
          {loadingAction === "sign-in" ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <LogIn aria-hidden="true" />
          )}
          Sign in
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => handleAuth("sign-up")}
          disabled={isBusy || !email || !password}
        >
          {loadingAction === "sign-up" ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <UserPlus aria-hidden="true" />
          )}
          Create account
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        className="w-full"
        onClick={() => handleAuth("magic-link")}
        disabled={isBusy || !email}
      >
        {loadingAction === "magic-link" ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Mail aria-hidden="true" />
        )}
        Email magic link
      </Button>
    </div>
  );
}
