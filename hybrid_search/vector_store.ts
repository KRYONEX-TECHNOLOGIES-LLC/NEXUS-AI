// vector_store.ts

import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { PineconeClient } from "@pinecone-database/pinecone";
import { SearchResult } from "./types";

export class VectorStore {
  private pineconeClient: PineconeClient;
  private pineconeIndex: string;
  private embeddings: OpenAIEmbeddings;

  constructor(private modelName: string) {
    this.pineconeClient = new PineconeClient();
    this.pineconeIndex = process.env.PINECONE_INDEX || "nexus-search";
    this.embeddings = new OpenAIEmbeddings({ modelName: this.modelName });
  }

  async init() {
    await this.pineconeClient.init({
      apiKey: process.env.PINECONE_API_KEY || "",
      environment: process.env.PINECONE_ENVIRONMENT || "",
    });
  }

  async embedAndStore(docs: { id: string; content: string }[]) {
    await this.init();
    const pineconeIndex = this.pineconeClient.Index(this.pineconeIndex);

    const documents = docs.map((doc) => ({
      pageContent: doc.content,
      metadata: { id: doc.id },
    }));

    await PineconeStore.fromDocuments(documents, this.embeddings, {
      pineconeIndex,
      textKey: "pageContent",
    });
  }

  async semanticSearch(query: string, k: number): Promise<SearchResult[]> {
    await this.init();
    const pineconeIndex = this.pineconeClient.Index(this.pineconeIndex);

    const vectorStore = await PineconeStore.fromExistingIndex(
      this.embeddings,
      {
        pineconeIndex,
        textKey: "pageContent",
      }
    );

    const results = await vectorStore.similaritySearch(query, k);
    return results.map((result, rank) => ({
      id: result.metadata.id,
      content: result.pageContent,
      score: result.score || 0,
      rank: rank + 1,
      source: 'vector' as const
    }));
  }
}