// PineconeStore: Existing Pinecone index se connect karke user ke question ko vector me badalta hai aur matching chunks search karta hai
import { PineconeStore } from '@langchain/pinecone';
import { minilmEmbeddings } from '../ai/ai.js';
import { getPineconeIndex } from '../config/pineCone.js';

/**
 * Ye function sirf Pinecone Vector DB ko query karta hai.
 * User ke question ko MiniLM se vector me badalta hai aur us YouTube video ke
 * sabse milte-julte (topK) chunks DB se nikal kar laata hai.
 */
export async function queryPinecone(ytUrl, question, topK = 5) {
  if (!ytUrl) {
    throw new Error('YouTube URL zaroori hai taaki sahi Pinecone DB search ho sake.');
  }
  if (!question?.trim()) {
    throw new Error('Question empty nahi ho sakta.');
  }

  // Step 1: Usi YouTube URL wale Pinecone index se connect kar rahe hain
  const pineconeIndex = await getPineconeIndex(ytUrl);

  // Step 2: Existing index ko LangChain PineconeStore se jod rahe hain
  // Dhyaan rahe: wahi same minilmEmbeddings use karna zaroori hai jo upload ke waqt use kiya tha
  const vectorStore = await PineconeStore.fromExistingIndex(minilmEmbeddings, {
    pineconeIndex,
  });

  // Step 3: User ke question se milte-julte topK chunks aur unke similarity scores nikal rahe hain
  const results = await vectorStore.similaritySearchWithScore(question, topK);

  // Step 4: Clean array format me matching chunks return kar rahe hain
  return results.map(([doc, score]) => ({
    text: doc.pageContent,
    score,
    metadata: doc.metadata,
  }));
}
