import { index } from '../../../config/pinecone.db.js';

export async function semanticSearch(queryVector: number[], topK = 5) {
  
  const result = await index.query({
    vector: queryVector,
    topK,
    includeMetadata: true,
  })
  const documents = result.matches.map((match) => {
    return match;
  });

  return documents;
}