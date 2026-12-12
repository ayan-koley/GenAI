import "dotenv/config";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { index, pc } from "../../config/pinecone.db.js";

async function ingestDocument(filePath: string) {
  // 1. Load PDF
  const loader = new PDFLoader(filePath);
  const documents = await loader.load();

  // 2. Split documents into chunks
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 3000,
    chunkOverlap: 400,
  });

  const chunks = await splitter.splitDocuments(documents);

  console.log(`Total chunks: ${chunks.length}`);

  // 3. Generate embeddings and upload in batches
  const batchSize = 96;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batchChunks = chunks.slice(i, i + batchSize);

    const texts = batchChunks.map((chunk) => chunk.pageContent);

    // Generate embeddings for the current batch
    const response = await pc.inference.embed({
      model: "llama-text-embed-v2",
      inputs: texts,
      parameters: {
        inputType: "passage",
        truncate: "END",
      },
    });

    // 4. Prepare Pinecone records
    const records = response.data.map((embedding, j) => {
      if (embedding.vectorType !== "dense") {
        throw new Error("Expected dense embedding");
      }

      const chunk = batchChunks[j];

      if (!chunk) {
        throw new Error(`No chunk found at index ${j}`);
      }

      const globalIndex = i + j;

      return {
        id: `dbms#chunk${globalIndex + 1}`,
        values: embedding.values,
        metadata: {
          document_id: "dbms",
          chunk_number: globalIndex + 1,
          chunk_text: chunk.pageContent,
          page:
            chunk.metadata.loc?.pageNumber ??
            chunk.metadata.page ??
            0,
          source: chunk.metadata.source ?? filePath,
        },
      };
    });

    // 5. Upload vectors
    await index.namespace("dbms").upsert({
      records,
    });

    console.log(
      `Uploaded ${Math.min(i + batchChunks.length, chunks.length)}/${chunks.length}`
    );
  }

  return {
    success: true,
    totalChunks: chunks.length,
  };
}

// Run ingestion
ingestDocument("./data/documents/dbms.pdf")
  .then(console.log)
  .catch(console.error);
