import { useState } from "react";
import { Github, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Unauthenticated landing card for GitHub sign-in via Better Auth.
 */
export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGitHubSignIn() {
    setLoading(true);
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: "github",
        callbackURL: window.location.origin,
      });
      if (result?.error) {
        setError(result.error.message || "Could not start GitHub sign in.");
        setLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reach the auth server.",
      );
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center py-12 text-center">
      <div className="card-chai w-full p-8 sm:p-12">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="size-3.5 text-emerald-500" />
          <span>Ephemeral session, zero chat storage</span>
        </div>

        <h1 className="text-[36px] font-semibold tracking-tight sm:text-5xl">
          Temporary AI chat, streamed live
        </h1>

        <p className="mx-auto mt-4 max-w-lg text-base text-muted-foreground md:text-lg">
          Sign in with GitHub to start a{" "}
          <span className="highlight">private live session</span>. Conversations
          stay in your browser tab and are never written to a database.
        </p>

        {error ? (
          <p
            role="alert"
            className="mt-5 text-sm font-medium text-destructive"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="solid"
            size="lg"
            onClick={handleGitHubSignIn}
            disabled={loading}
          >
            <Github className="size-4" />
            <span>{loading ? "Redirecting to GitHub..." : "Continue with GitHub"}</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
