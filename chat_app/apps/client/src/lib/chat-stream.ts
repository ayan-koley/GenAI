export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

interface StreamChatOptions {
  messages: Array<{ role: ChatRole; content: string }>;
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
}

const API_BASE = import.meta.env.VITE_API_URL || "";

/**
 * Sends the in-memory conversation to POST /api/chat and streams plain-text
 * chunks back to the caller without persisting anything to a database.
 */
export async function streamTemporaryChat({
  messages,
  signal,
  onChunk,
}: StreamChatOptions): Promise<void> {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    signal,
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      errorText || `Chat request failed with status ${response.status}`,
    );
  }

  if (!response.body) {
    throw new Error("Streaming response body is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      onChunk(decoder.decode(value, { stream: true }));
    }
  }

  const remainder = decoder.decode();
  if (remainder) {
    onChunk(remainder);
  }
}
