import { queryPinecone } from '../queryVectorDb/queryPinecone.js';
import { getGeminiConfig } from '../config/aiConfig.js';

/**
 * Ye function user ka question leta hai:
 * 1) queryPinecone() se YouTube video ke relevant chunks nikalta hai
 * 2) Gemini AI ko sirf wahi chunks dekar poochta hai ki video ke hisaab se answer do
 */
export async function askYouTubeQuestion(ytUrl, question, topK = 5) {
  if (!ytUrl) {
    throw new Error('YouTube URL zaroori hai.');
  }
  if (!question?.trim()) {
    throw new Error('Question zaroori hai.');
  }

  // Step 1: Pinecone DB se video ke sabse relevant chunks lao
  const matchedChunks = await queryPinecone(ytUrl, question, topK);

  if (!matchedChunks.length) {
    return {
      answer: 'Is YouTube video ke data me is sawal se judi koi jaankari nahi mili.',
      sources: [],
    };
  }

  // Step 2: Saare matched chunks ko ek readable context string me jod rahe hain
  const context = matchedChunks
    .map((chunk, index) => `[Chunk ${index + 1}]\n${chunk.text}`)
    .join('\n\n');

  // Step 3: Gemini ko strict instruction de rahe hain ki SIRF diye gaye video context se hi jawab de
  const prompt = `You are a helpful assistant answering questions about a YouTube video.
Answer the user's question using ONLY the YouTube video context provided below.
If the answer is not in the context, clearly say: "Mujhe is video ke transcript/description me iska jawab nahi mila."

YouTube Video Context:
${context}

User Question: ${question}`;

  // Step 4: config/aiConfig.js se Gemini client lekar answer generate kar rahe hain
  const { ai, model } = getGeminiConfig();
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  return {
    answer: response.text,
    sources: matchedChunks,
  };
}
