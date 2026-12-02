import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Step 1: .env file ka exact path nikal rahe hain taaki kisi bhi folder se run karne par keys mil jayein
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Helper: YouTube URL ko valid Pinecone index name me convert karta hai.
 * Kyuki Pinecone index name me sirf small letters (a-z), numbers (0-9), aur hyphen (-) hi allowed hain.
 */
export function toPineconeIndexName(ytUrl) {
  const match = ytUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  const rawName = match ? `yt-${match[1]}` : ytUrl;

  return rawName
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 45);
}

/**
 * Pinecone se connect karta hai aur agar index nahi bana hai to khud bana deta hai.
 * MiniLM model 384 numbers (dimensions) ka vector deta hai, isliye dimension: 384 rakha hai.
 */
export async function getPineconeIndex(ytUrl) {
  if (!process.env.PINECONE_API_KEY) {
    throw new Error('PINECONE_API_KEY .env file me missing hai.');
  }

  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  const indexName = toPineconeIndexName(ytUrl);

  // Check kar rahe hain ki Pinecone me ye index pehle se hai ya nahi
  const { indexes = [] } = await pc.listIndexes();
  const exists = indexes.some((idx) => idx.name === indexName);

  if (!exists) {
    // Naya index create kar rahe hain (384 dims + cosine similarity MiniLM ke liye best hai)
    await pc.createIndex({
      name: indexName,
      dimension: 384,
      metric: 'cosine',
      spec: {
        serverless: {
          cloud: process.env.PINECONE_CLOUD?.trim() || 'aws',
          region: process.env.PINECONE_REGION?.trim() || 'us-east-1',
        },
      },
      waitUntilReady: true,
    });
  }

  return pc.index(indexName);
}
