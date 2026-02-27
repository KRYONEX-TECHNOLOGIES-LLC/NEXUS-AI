// bm25.ts

import { SearchResult } from './types';

export class BM25Index {
  private index: Map<string, Map<string, number>> = new Map();
  private docFreq: Map<string, number> = new Map();
  private docCount: number = 0;
  private avgDocLen: number = 0;
  private docLengths: Map<string, number> = new Map();
  private k1: number = 1.5;
  private b: number = 0.75;

  async indexDocuments(docs: {id: string, content: string}[]) {
    const totalDocLen = docs.reduce((sum, doc) => sum + this.tokenize(doc.content).length, 0);
    this.docCount = docs.length;
    this.avgDocLen = this.docCount > 0 ? totalDocLen / this.docCount : 0;

    for (const doc of docs) {
      const tokens = this.tokenize(doc.content);
      this.docLengths.set(doc.id, tokens.length);
      const termFreq = new Map<string, number>();

      for (const token of tokens) {
        termFreq.set(token, (termFreq.get(token) || 0) + 1);
        this.docFreq.set(token, (this.docFreq.get(token) || 0) + 1);
      }

      this.index.set(doc.id, termFreq);
    }
  }

  async search(query: string, k: number): Promise<SearchResult[]> {
    const queryTokens = this.tokenize(query);
    const scores = new Map<string, number>();

    for (const token of queryTokens) {
      const df = this.docFreq.get(token) || 0;
      const idf = Math.log((this.docCount - df + 0.5) / (df + 0.5) + 1);

      for (const [docId, termFreq] of this.index.entries()) {
        const tf = termFreq.get(token) || 0;
        const docLen = this.docLengths.get(docId) || 0;
        const scoreComponent = (tf * (this.k1 + 1)) / (tf + this.k1 * (1 - this.b + this.b * docLen / this.avgDocLen));
        const prevScore = scores.get(docId) || 0;
        scores.set(docId, prevScore + idf * scoreComponent);
      }
    }

    const sortedResults = Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, k)
      .map(([docId, score], rank) => ({
        id: docId,
        content: '',
        score,
        rank: rank + 1,
        source: 'bm25' as const
      }));

    return sortedResults;
  }

  private tokenize(text: string): string[] {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(token => token.length > 0);
  }
}