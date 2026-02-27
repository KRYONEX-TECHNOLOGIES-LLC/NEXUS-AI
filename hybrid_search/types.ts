// types.ts

export type Document = {
  id: string;
  content: string;
  metadata: Record<string, any>;
};

export type SearchResult = {
  id: string;
  content: string;
  score: number;
  rank: number;
  source: 'bm25' | 'vector' | 'fused';
};

export type SearchFeedback = {
  query: string;
  clickedDocId: string;
  relevanceScore: number;
  timestamp: Date;
};

export type SearchConfig = {
  k: number; // number of results to return
  bm25Weight: number;
  vectorWeight: number;
  minScore: number;
  maxResultsPerSource: number;
};

export type SearchStats = {
  totalResults: number;
  bm25Results: number;
  vectorResults: number;
  fusionTimeMs: number;
  bm25TimeMs: number;
  vectorTimeMs: number;
};

export type IndexStats = {
  totalDocuments: number;
  totalTerms: number;
  averageDocumentLength: number;
  lastIndexed: Date;
  storageSizeBytes: number;
};

export type FusionMethod = 'rrf' | 'weighted' | 'borda' | 'comb_sum';

export type SearchRequest = {
  query: string;
  config?: Partial<SearchConfig>;
  filters?: {
    documentType?: string;
    dateRange?: { start: Date; end: Date };
    metadata?: Record<string, any>;
  };
};

export type SearchResponse = {
  results: SearchResult[];
  stats: SearchStats;
  facets?: Record<string, any>;
};