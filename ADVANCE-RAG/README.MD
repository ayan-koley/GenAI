## Multi-Query Pipeline
<img src="./server/data/images/mq.png" alt="Multi-Query Pipeline" width="600">

### Steps 
1. Receive the original user query.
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