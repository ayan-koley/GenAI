import { useEffect, useRef, useState } from "react";
import { ArrowUp, Square, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { streamTemporaryChat, type ChatMessage } from "@/lib/chat-stream";
import { cn } from "@/lib/utils";

const STARTER_PROMPTS = [
  "Explain how HTTP streaming works in Express",
  "Review a TypeScript function for edge cases",
  "Suggest a clean folder structure for a full-stack app",
];

function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

interface ChatWorkspaceProps {
  userName: string;
}

/**
 * Ephemeral streaming chat interface. Messages live only in React state and
 * disappear on refresh, sign out, or clear.
 */
export function ChatWorkspace({ userName }: ChatWorkspaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function sendPrompt(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    setInput("");

    const userMsg: ChatMessage = {
      id: createId(),
      role: "user",
      content: trimmed,
    };
    const assistantId = createId();
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamTemporaryChat({
        messages: nextHistory.map(({ role, content }) => ({ role, content })),
        signal: controller.signal,
        onChunk: (chunk) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId
                ? { ...msg, content: msg.content + chunk }
                : msg,
            ),
          );
        },
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // User stopped the stream intentionally.
      } else {
        const message =
          err instanceof Error ? err.message : "Failed to stream response.";
        setError(message);
        setMessages((prev) =>
          prev.filter((msg) => msg.id !== assistantId || msg.content.length > 0),
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleClear() {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    setMessages([]);
    setError(null);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(input);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
        <div>
          <h1 className="text-lg font-medium tracking-tight">
            Temporary chat
          </h1>
          <p className="text-xs text-muted-foreground">
            Signed in as {userName}. Messages stay in memory only and are never saved.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={messages.length === 0 && !isStreaming}
        >
          <Trash2 className="size-3.5" />
          <span>Clear chat</span>
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto py-2">
        {messages.length === 0 ? (
          <div className="card-chai p-6 sm:p-8">
            <h2 className="font-montserrat text-base font-medium">
              Start a conversation
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Ask anything below for a{" "}
              <span className="highlight">live streamed reply</span>. Closing
              this tab clears everything.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendPrompt(prompt)}
                  className="cursor-pointer rounded-lg border border-border bg-background/60 px-3 py-2 text-left text-xs text-foreground transition-colors duration-200 hover:border-foreground/30 hover:bg-accent/50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const isEmptyStreaming =
              !isUser && isStreaming && msg.content.length === 0;

            return (
              <div
                key={msg.id}
                className={cn(
                  "flex w-full",
                  isUser ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                    isUser
                      ? "bg-primary text-primary-foreground"
                      : "card-chai text-foreground",
                  )}
                >
                  {isEmptyStreaming ? (
                    <span className="text-muted-foreground">Thinking...</span>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="card-chai flex items-end gap-2 p-2.5"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message the assistant (Enter to send, Shift+Enter for new line)..."
          rows={2}
          disabled={isStreaming}
          className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60"
        />

        {isStreaming ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleStop}
            aria-label="Stop generating"
            title="Stop generating"
          >
            <Square className="size-4" />
          </Button>
        ) : (
          <Button
            type="submit"
            variant="solid"
            size="icon"
            disabled={!input.trim()}
            iconRight={null}
            aria-label="Send message"
            title="Send message"
          >
            <ArrowUp className="size-4" />
          </Button>
        )}
      </form>
    </section>
  );
}
