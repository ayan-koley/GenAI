import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth.js';
import { streamAssistantResponse, type ChatMessageInput } from './chat/groq.service.js';

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
        methods: ['GET', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
);

// Mount Better Auth before express.json() so it can handle raw request bodies.
app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json());

app.get('/api/health', (_req, res) => {
    res.send('Server is healthy');
});

function isValidMessages(value: unknown): value is ChatMessageInput[] {
    if (!Array.isArray(value) || value.length === 0) return false;
    return value.every(
        (item) =>
            typeof item === 'object' &&
            item !== null &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string',
    );
}

app.post('/api/chat', async (req, res) => {
    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const messages = req.body?.messages;
    if (!isValidMessages(messages)) {
        res.status(400).json({ error: 'Invalid messages payload' });
        return;
    }

    const abortController = new AbortController();
    req.on('close', () => {
        if (!res.writableEnded) {
            abortController.abort();
        }
    });

    try {
        const result = streamAssistantResponse(messages, abortController.signal);

        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.flushHeaders();

        for await (const textPart of result.textStream) {
            if (abortController.signal.aborted) break;
            res.write(textPart);
        }

        if (!res.writableEnded) {
            res.end();
        }
    } catch (err: unknown) {
        if (abortController.signal.aborted) {
            if (!res.writableEnded) res.end();
            return;
        }
        const message = err instanceof Error ? err.message : 'Streaming failed';
        console.error('Error streaming chat response:', message);
        if (!res.headersSent) {
            res.status(500).json({ error: message });
        } else if (!res.writableEnded) {
            res.end();
        }
    }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
