import { GoogleGenAI } from "@google/genai";
import { pc } from '../../../config/pinecone.db.js';
import type { Embedding } from "@pinecone-database/pinecone/dist/pinecone-generated-ts-fetch/inference/models/index.js";

export async function embeddingQuery(query: string): Promise<Embedding | undefined> {
    if (!query.trim()) {
        throw new Error("Cannot generate an embedding for an empty query.");
    }

    const ai = new GoogleGenAI({});
    
    const response = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: query,
    });

    const response_pinecone = await pc.inference.embed({
        model: 'llama-text-embed-v2',
        inputs: [query],
        parameters: {
            input_type: "query"
        }
    })

   return response_pinecone.data[0];
}