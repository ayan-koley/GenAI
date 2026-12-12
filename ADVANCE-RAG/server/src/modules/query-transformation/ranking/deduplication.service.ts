type DocumentMatch = {
  id: string;
  score?: number;
  metadata?: Record<string, unknown>;
};

function getDocumentKey(document: DocumentMatch): string {
  const content = ['text', 'content', 'pageContent']
    .map((field) => document.metadata?.[field])
    .find((value): value is string => typeof value === 'string' && value.trim().length > 0);

  return content
    ? `content:${content.trim().replace(/\s+/g, ' ')}`
    : `id:${document.id}`;
}

export function deduplicateDocuments<T extends DocumentMatch>(documents: T[]): T[] {
  const uniqueDocuments = new Map<string, T>();

  for (const document of documents) {
    const key = getDocumentKey(document);
    const existing = uniqueDocuments.get(key);

    if (!existing || (document.score ?? -Infinity) > (existing.score ?? -Infinity)) {
      uniqueDocuments.set(key, document);
    }
  }

  return [...uniqueDocuments.values()];
}