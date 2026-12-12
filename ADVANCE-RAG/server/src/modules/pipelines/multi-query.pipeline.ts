/**
 * 
 * 1. Receive the original user query.
2. Generate multiple queries using multi-query.service.ts (LLM).
3. Validate generated queries and include the original query.
4. Generate embeddings for all queries using embedding.service.ts.
5. Perform parallel retrieval using retrieval.service.ts.
6. Aggregate retrieved documents from all query results.
7. Remove duplicate documents using deduplication.service.ts.
10. Select final Top-K documents.
11. Build context using context-builder.ts.
12. Generate the final answer using answer-generator.ts.
13. Return the answer with source references.
 */
import 'dotenv/config';
import { embeddingQuery } from "../query-transformation/embedding/embedding.service.js";
import { generateQuery } from "../query-transformation/retrieval/retrieval.service.js";
import { semanticSearch } from "../query-transformation/retrieval/vector-retriever.js";
import { deduplicateDocuments } from '../query-transformation/ranking/deduplication.service.js';
import { buildContext } from '../query-transformation/generation/context.builder.js';
import { generateAnswer } from '../query-transformation/generation/answer-generator.js';

async function multiQueryPipeline(originalQuery: string) {
  if(!originalQuery || originalQuery.trim() === '') {
    throw new Error('Original query cannot be empty.');
  }

  const QUERY_GENERATION_PROMPT = "Generate multiple relevant queries based on the original query. Generate maximum 5 queries. Each query unique from other";
  //Generate multiple queries using multi-query.service.ts (LLM).
  const generatedQueries = await generateQuery(originalQuery, QUERY_GENERATION_PROMPT);

  // Validate generated queries and include the original query.
  const queries = [];
  for(const query of generatedQueries) {
    if(query && query.trim() !== '') {
      queries.push(query);
    }
  }
  queries.push(originalQuery);


  // Generate embeddings for all queries using embedding.service.ts.
  const embeddings = await Promise.all(queries.map(query => embeddingQuery(query)));
  // const singleEmbedding = await embeddingQuery(originalQuery);

  // Perform parallel retrieval using retrieval.service.ts.
  const retrievalResults = await Promise.all(embeddings.map(embedding => {
    // Assuming retrieveDocuments is a function that takes an embedding and returns documents.
    
    if(embedding) {
      return semanticSearch(embedding.values as number[]);
    }
  }));
  
  // Aggregate retrieved documents from all query results.
  const aggregatedDocuments = retrievalResults.flat().filter(doc => doc !== undefined);

  // Remove duplicate documents using deduplication.service.ts.
  const uniqueDocuments = deduplicateDocuments(aggregatedDocuments);
  const {context} = buildContext(uniqueDocuments);
  // console.log(context)
  // console.log('\n---\n')

  const answer = await generateAnswer(originalQuery, context);

  // console.log(JSON.stringify(uniqueDocuments));
  console.log(answer);
}

multiQueryPipeline("what is RDBMS").catch(err => {
  console.error(`Error in multi-query pipeline: ${err.message}`);
});