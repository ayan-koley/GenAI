/**
 * create docs
 * chunking
 * embedding
 * store in vector db
 */
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import type { Document } from '@langchain/core/documents'
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { QdrantVectorStore } from '@langchain/qdrant'


export class DataIngestion {

    private filePath: string;
    constructor(filePath: string) {
        this.filePath = filePath;
    }

    public async loadFile(): Promise<Document<Record<string, any>>[]> {
        // load pdf from the file path
        const loader = new PDFLoader(this.filePath, {
            splitPages: true,
        });
        const docs = await loader.load();

        console.log(docs.length);

        return docs;
    }

    public async chunkDocuments(documents: Document<Record<string, any>>[]): Promise<Document<Record<string, any>>[]> {

        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200,
        });

        const chunkedDocs = await textSplitter.splitDocuments(documents);
        // console.log('Chunked documents:', chunkedDocs);
        return chunkedDocs;
    }

    public async initEmbeddingModel(): Promise<GoogleGenerativeAIEmbeddings> {
        // embedding
        const GoogleModel = new GoogleGenerativeAIEmbeddings({
            apiKey: 'google_api_key',
            model: "gemini-embedding-2",
        });

        return GoogleModel;
    }

    public async storeInVectorDB(chunks: Document<Record<string, any>>[]): Promise<void> {
        const GoogleModel = await this.initEmbeddingModel();
        // store in vector db
        const vectorStore = await QdrantVectorStore.fromExistingCollection(
            GoogleModel,
            {
                url: "http://localhost:6333",
                collectionName: "RAG_BASIC"
            }
        );

        console.log(chunks.length);

        await vectorStore.addDocuments(chunks);
        console.log('🟢 Success')
    }
}