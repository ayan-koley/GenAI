import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";

import { AuthGate } from "@/components/auth-gate";
import { Backdrop } from "@/components/backdrop";
import { ChatWorkspace } from "@/components/chat-workspace";
import { Logo } from "@/components/logo";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function AppShell() {
  const { data: session, isPending } = authClient.useSession();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    await authClient.signOut();
  }

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-hidden">
      <Backdrop />

      <header
        className={cn(
          "sticky top-0 z-30 transition-colors duration-200",
          scrolled
            ? "border-b border-border/60 bg-background/80 backdrop-blur-md"
            : "bg-transparent",
        )}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 sm:px-12">
          <a
            href="/"
            aria-label="ChaiChat home"
            className="inline-flex items-center gap-2 text-foreground"
          >
            <Logo />
          </a>

          <div className="flex items-center gap-3">
            <ThemeSwitcher />
            {session?.user ? (
              <div className="flex items-center gap-2.5">
                {session.user.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "GitHub user"}
                    className="size-7 rounded-full border border-border object-cover"
                  />
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                >
                  <LogOut className="size-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pb-8 sm:px-12">
        {isPending ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm text-muted-foreground">Checking session...</p>
          </div>
        ) : session?.user ? (
          <ChatWorkspace
            userName={session.user.name || session.user.email || "GitHub user"}
          />
        ) : (
          <AuthGate />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <AppShell />
    </ThemeProvider>
  );
}
