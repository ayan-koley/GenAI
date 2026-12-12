export interface RetrievedDocument {
  id: string;
  score?: number;
  metadata?: {
    chunk_text?: string;
    document_id?: string;
    chunk_number?: number;
    page?: number;
    source?: string;
  };
}

export interface ContextDocument {
  id: string;
  content: string;
  documentId: string;
  chunkNumber: number;
  page: number;
  source: string;
  score?: number | undefined;
}

export interface BuiltContext {
  context: string;
  documents: ContextDocument[];
  totalDocuments: number;
  sources: string[];
}

export function buildContext(
  retrievedDocuments: RetrievedDocument[],
): BuiltContext {
  // 1. Validate and filter retrieved documents
  const validDocuments = retrievedDocuments.filter((doc) =>
    doc.metadata?.chunk_text?.trim(),
  );

  // 2. Normalize document metadata
  const documents: ContextDocument[] = validDocuments.map((doc) => ({
    id: doc.id,
    content: doc.metadata!.chunk_text!.trim(),
    documentId: doc.metadata?.document_id ?? "unknown",
    chunkNumber: doc.metadata?.chunk_number ?? 0,
    page: doc.metadata?.page ?? 0,
    source: doc.metadata?.source ?? "unknown",
    score: doc.score,
  }));

  // 3. Format documents into LLM context
  const context = documents
    .map(
      (doc, index) => `
[Document ${index + 1}]
Document ID: ${doc.documentId}
Source: ${doc.source}
Page: ${doc.page}
Content:
${doc.content}
`,
    )
    .join("\n---\n");

  // 4. Extract unique sources
  const sources = [...new Set(documents.map((doc) => doc.source))];

  // 5. Return structured context
  return {
    context,
    documents,
    totalDocuments: documents.length,
    sources,
  };
}
