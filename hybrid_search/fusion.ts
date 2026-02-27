// fusion.ts

type SearchResult = {
  id: string;
  score: number;
  rank: number;
};

type NormalizedResults = {
  bm25: SearchResult[];
  vector: SearchResult[];
};

export function normalizeScores(results: NormalizedResults): NormalizedResults {
  const normalize = (scores: number[]): number[] => {
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    if (max - min === 0) return scores.map(() => 0.5);
    return scores.map((s) => (s - min) / (max - min));
  };

  const bm25Scores = results.bm25.map((r) => r.score);
  const vectorScores = results.vector.map((r) => r.score);

  const normalizedBm25 = normalize(bm25Scores);
  const normalizedVector = normalize(vectorScores);

  return {
    bm25: results.bm25.map((r, i) => ({ ...r, score: normalizedBm25[i] })),
    vector: results.vector.map((r, i) => ({ ...r, score: normalizedVector[i] })),
  };
}

export function reciprocalRankFusion(results: NormalizedResults, k = 60): SearchResult[] {
  const combined: Record<string, number> = {};

  results.bm25.forEach((r, i) => {
    combined[r.id] = (combined[r.id] || 0) + 1 / (k + i + 1);
  });

  results.vector.forEach((r, i) => {
    combined[r.id] = (combined[r.id] || 0) + 1 / (k + i + 1);
  });

  const fused = Object.entries(combined).map(([id, score]) => ({
    id,
    score,
    rank: 0,
  }));

  fused.sort((a, b) => b.score - a.score);

  return fused.map((r, i) => ({ ...r, rank: i + 1 }));
}

export function calculateOptimalWeights(feedbackData: {query: string, clickedDocId: string, relevanceScore: number}[]): {bm25: number, vector: number} {
  if (feedbackData.length === 0) {
    return { bm25: 0.5, vector: 0.5 };
  }

  let bm25Correct = 0;
  let vectorCorrect = 0;
  let total = 0;

  for (const feedback of feedbackData) {
    if (feedback.relevanceScore >= 0.8) {
      bm25Correct += 1;
      vectorCorrect += 1;
      total += 1;
    }
  }

  if (total === 0) {
    return { bm25: 0.5, vector: 0.5 };
  }

  const bm25Weight = Math.min(0.9, Math.max(0.1, 0.5 + (bm25Correct - total / 2) / total));
  const vectorWeight = Math.min(0.9, Math.max(0.1, 0.5 + (vectorCorrect - total / 2) / total));

  const sum = bm25Weight + vectorWeight;
  return {
    bm25: bm25Weight / sum,
    vector: vectorWeight / sum
  };
}