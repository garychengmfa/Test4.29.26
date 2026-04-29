import Link from "next/link";
import { FileSpreadsheet, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

type SiteHeaderProps = {
  userEmail?: string | null;
};

export function SiteHeader({ userEmail }: SiteHeaderProps) {
  return (
    <header className="border-b bg-background/95">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <FileSpreadsheet className="size-5" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-normal">
            PDF to Excel Transcript
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {userEmail ? (
            <>
              <span className="max-w-[220px] truncate text-sm text-muted-foreground">
                {userEmail}
              </span>
              <form action="/auth/sign-out" method="post">
                <Button type="submit" variant="outline" size="sm">
                  <LogOut aria-hidden="true" />
                  Sign out
                </Button>
              </form>
            </>
          ) : (
            <Button asChild size="sm">
              <Link href="/auth">
                <LogIn aria-hidden="true" />
                Sign in
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
