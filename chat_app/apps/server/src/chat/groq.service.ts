import { streamText } from 'ai';
import { groq } from "@ai-sdk/groq";
import { groqConfig } from './groq.config.js';

export interface ChatMessageInput {
    role: 'user' | 'assistant';
    content: string;
}

/**
 * Creates a streaming Groq response for an in-memory conversation.
 * Nothing is persisted to the database.
 */
export function streamAssistantResponse(
    messages: ChatMessageInput[],
    abortSignal?: AbortSignal,
) {
    return streamText({
        model: groq(groqConfig.groq_model),
        system: 'You are a helpful, concise AI assistant in a temporary chat session.',
        messages,
        ...(abortSignal ? { abortSignal } : {}),
    });
}
