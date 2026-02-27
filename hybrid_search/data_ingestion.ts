import { BM25Index } from './bm25';
import { VectorStore } from './vector_store';
import { normalizeScores, reciprocalRankFusion, calculateOptimalWeights } from './fusion';

type Document = {
  id: string;
  content: string;
  metadata: Record<string, any>;
};

type SearchFeedback = {
  query: string;
  clickedDocId: string;
  relevanceScore: number;
};

export class HybridIngestionPipeline {
  private bm25 = new BM25Index();
  private vectorStore = new VectorStore('all-MiniLM-L6-v2');
  private fusionWeights = { bm25: 0.5, vector: 0.5 };

  async ingest(docs: Document[]): Promise<void> {
    await Promise.all([
      this.bm25.indexDocuments(docs),
      this.vectorStore.embedAndStore(docs)
    ]);
  }

  async search(query: string, k = 50): Promise<Document[]> {
    const [bm25Results, vectorResults] = await Promise.all([
      this.bm25.search(query, k),
      this.vectorStore.semanticSearch(query, k)
    ]);

    const normalizedResults = normalizeScores({
      bm25: bm25Results,
      vector: vectorResults
    });

    return reciprocalRankFusion(normalizedResults, this.fusionWeights);
  }

  async updateWeights(feedbackData: SearchFeedback[]): Promise<void> {
    const newWeights = calculateOptimalWeights(feedbackData);
    this.fusionWeights = { ...this.fusionWeights, ...newWeights };
  }
}