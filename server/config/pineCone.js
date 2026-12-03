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

// 1 hour = 60 minutes * 60 seconds * 1000 ms
const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000;

// Har Pinecone index ke liye ek timer store karte hain (indexName -> timeoutId)
const inactivityTimers = new Map();

/**
 * Jab bhi user upload kare ya question puche, ye function 1 hour ka timer reset kar deta hai.
 * Agar user page refresh kar de ya tab band kar de aur 1 hour tak koi activity na ho,
 * to backend khud hi Pinecone index delete kar dega.
 */
export function touchPineconeActivity(ytUrl) {
  const indexName = toPineconeIndexName(ytUrl);

  // Agar pehle se timer chal raha hai to usko cancel karke naya 1 hour ka timer lagao
  if (inactivityTimers.has(indexName)) {
    clearTimeout(inactivityTimers.get(indexName));
  }

  const timer = setTimeout(async () => {
    inactivityTimers.delete(indexName);
    try {
      const res = await deletePineconeIndex(ytUrl);
      console.log('[Auto-Delete 1h inactivity]', res.message);
    } catch (err) {
      console.error(`[Auto-Delete failed for ${indexName}]:`, err.message);
    }
  }, INACTIVITY_TIMEOUT_MS);

  inactivityTimers.set(indexName, timer);
}

/**
 * Jab user ki querying khatam ho jaye, tab ye function us YouTube video ka
 * Pinecone index (DB) permanently delete kar deta hai taaki free tier me space bache.
 */
export async function deletePineconeIndex(ytUrl) {
  if (!process.env.PINECONE_API_KEY) {
    throw new Error('PINECONE_API_KEY .env file me missing hai.');
  }

  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  const indexName = toPineconeIndexName(ytUrl);

  // Agar manual delete ho gaya to pending auto-delete timer bhi clear kar do
  if (inactivityTimers.has(indexName)) {
    clearTimeout(inactivityTimers.get(indexName));
    inactivityTimers.delete(indexName);
  }

  // Check kar rahe hain ki index exist karta hai ya nahi, phir delete karte hain
  const { indexes = [] } = await pc.listIndexes();
  const exists = indexes.some((idx) => idx.name === indexName);

  if (exists) {
    await pc.deleteIndex(indexName);
  }

  return {
    success: true,
    deleted: exists,
    indexName,
    message: exists
      ? `Pinecone index "${indexName}" successfully delete ho gaya.`
      : `Pinecone index "${indexName}" pehle se hi exist nahi karta.`,
  };
}
