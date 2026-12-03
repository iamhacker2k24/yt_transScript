// Document: LangChain ka standard data box jisme text (pageContent) aur extra info (metadata) rakhte hain
import { Document } from '@langchain/core/documents';
// RecursiveCharacterTextSplitter: Lambe transcript ko chote chunks me todta hai (paragraph -> line -> word ke hisaab se)
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
// PineconeStore: LangChain aur Pinecone DB ke beech bridge hai — khud vectors banwakar Pinecone me save (upsert) kar deta hai
import { PineconeStore } from '@langchain/pinecone';
import { getYouTubeInfo } from '../getVideoInfo/ytVideo_descrip.js';
import { ytVideo_text } from '../getVideoInfo/ytVideo_text.js';
import { minilmEmbeddings } from '../ai/ai.js';
import { getPineconeIndex, toPineconeIndexName } from '../config/pineCone.js';

/**
 * Ye function user ke YouTube URL se video info + transcript nikalta hai,
 * usko chote chunks me todta hai, MiniLM se vector banata hai,
 * aur Pinecone Vector DB me upload kar deta hai.
 */
export async function uploadYouTubeToPinecone(ytUrl) {
  if (!ytUrl) {
    throw new Error('YouTube URL zaroori hai.');
  }

  // Step 1: getVideoInfo folder ke functions se video ka title/description aur transcript nikal rahe hain
  const [videoInfo, transcriptData] = await Promise.all([
    getYouTubeInfo(ytUrl),
    ytVideo_text(ytUrl),
  ]);

  const fullText = transcriptData?.fullText?.trim();
  if (!fullText) {
    throw new Error('Is YouTube video ka transcript nahi mila.');
  }

  // Step 2: MiniLM model ek baar me ~256 tokens hi padh sakta hai,
  // isliye lambe transcript ko 700 characters ke chote tukdon (chunks) me tod rahe hain.
  // chunkOverlap: 100 rakhne se ek chunk aur agle chunk ke beech context toot-ta nahi hai.
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 700,
    chunkOverlap: 100,
  });

  const metadata = {
    url: ytUrl,
    title: videoInfo?.Title || 'Unknown Title',
    channel: videoInfo?.Channel || 'Unknown Channel',
  };

  // Step 3: Transcript ko LangChain Documents me convert kar rahe hain
  const splitDocs = await splitter.createDocuments([fullText], [
    { ...metadata, source: 'transcript' },
  ]);

  const docs = splitDocs.map(
    (doc, index) =>
      new Document({
        pageContent: doc.pageContent,
        metadata: { ...doc.metadata, chunkIndex: index },
      })
  );

  // Step 4: Video ka Title aur Description bhi ek alag Document me add kar rahe hain
  // taaki agar user video ke topic ya author ke baare me puche to wo bhi search me aaye.
  if (videoInfo?.Description && videoInfo.Description !== 'Not found') {
    docs.unshift(
      new Document({
        pageContent: `Title: ${metadata.title}\nChannel: ${metadata.channel}\nDescription:\n${videoInfo.Description}`,
        metadata: { ...metadata, source: 'metadata', chunkIndex: -1 },
      })
    );
  }

  // Step 5: YouTube URL ke naam se Pinecone index le rahe hain (nahi hoga to auto-create ho jayega)
  const pineconeIndex = await getPineconeIndex(ytUrl);

  // Step 6: LangChain PineconeStore har chunk ko MiniLM se 384-dim vector me badal kar Pinecone me save kar dega
  await PineconeStore.fromDocuments(docs, minilmEmbeddings, {
    pineconeIndex,
  });

  return {
    success: true,
    message: 'YouTube video data successfully uploaded to Pinecone!',
    indexName: toPineconeIndexName(ytUrl),
    title: metadata.title,
    channel: metadata.channel,
    chunksUploaded: docs.length,
  };
}
