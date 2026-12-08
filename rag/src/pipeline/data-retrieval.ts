/**
 * embedding input
 * retrieve relevant docs in vector db
 * return results
 */


import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { QdrantVectorStore } from "@langchain/qdrant";  
import type { DocumentInterface } from '@langchain/core/documents'

export async function retrieveRelevantDocuments(query: string): Promise<DocumentInterface<Record<string, any>>[]> {

    const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: 'google_api_key',
        model: "gemini-embedding-2",
    });

    const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
        url: "http://localhost:6333",
        collectionName: "RAG_BASIC",
    });

    const results = await vectorStore.similaritySearch(query, 3);

    return results;
}
