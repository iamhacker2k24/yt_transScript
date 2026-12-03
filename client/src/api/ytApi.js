import axios from 'axios';

// Axios instance: sabhi API calls isi baseURL par jayengi (dev me Vite proxy /api -> localhost:5000 handle karta hai)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Step 1: Backend ko YouTube URL bhejta hai -> transcript extract hokar Pinecone me upload hota hai.
 */
export async function uploadYouTubeVideo(yt_url) {
  const { data } = await api.post('/api/upload', { yt_url });
  return data;
}

/**
 * Step 2: User ka question aur YouTube URL bhejta hai -> Pinecone + Gemini se answer aata hai.
 */
export async function askYouTubeQuestion(yt_url, question, topK = 5) {
  const { data } = await api.post('/api/ask', { yt_url, question, topK });
  return data;
}

/**
 * Step 3: Jab query session khatam ho jaye -> us video ka Pinecone DB (index) delete karta hai.
 */
export async function deleteYouTubeIndex(yt_url) {
  const { data } = await api.delete('/api/delete', { data: { yt_url } });
  return data;
}
