// import { PDFLoader } from "../node_modules/@langchain/community/dist/document_loaders/fs/pdf.cjs";
// import { GoogleGenerativeAIEmbeddings } from "../node_modules/@langchain/google-genai/dist/index.cjs";
// import 'dotenv/config';
// import { QdrantVectorStore } from "../node_modules/@langchain/qdrant/dist/index.cjs";

import { DataIngestion } from "./pipeline/data-ingestion.js";
import { retrieveRelevantDocuments } from "./pipeline/data-retrieval.js";

// async function generateVectorEmbeddingForFile(filepath: string) {
   
//   try {
//     if(process.env.GOOGLE_API_KEY === undefined) {
//         throw new Error("GOOGLE_API_KEY is not defined in the environment variables.");
//     }
//     // load document
//   const loader = new PDFLoader(filepath);
//   const docs = await loader.load();

//   // embedding
//   const GoogleModel = new GoogleGenerativeAIEmbeddings({
//     apiKey: process.env.GOOGLE_API_KEY,
//     model: "gemini-embedding-2",
//   });
  
//   // store
//     const vectorStore = await QdrantVectorStore.fromExistingCollection(
//        GoogleModel,
//         {
//             url: "http://localhost:6333",
//             collectionName: "learning"
//         }
//     )

//     vectorStore.addDocuments(docs).catch((error) => {
//       console.error("Error adding documents to vector store:", error);
//     });

//     console.log("Vector embeddings generated and stored successfully.");

//   } catch (error) {
//     console.error("Error generating vector embeddings:", error);
//   }
// }

// generateVectorEmbeddingForFile("./src/cc.pdf")


async function insertData() {
  const filePath = "./data/rme.pdf";
  const dataIngestion = new DataIngestion(filePath);
  const documents = await dataIngestion.loadFile();
  const chunks = await dataIngestion.chunkDocuments(documents);
  await dataIngestion.storeInVectorDB(chunks);

}
insertData();