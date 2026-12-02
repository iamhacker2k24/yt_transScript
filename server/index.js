import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { uploadYouTubeToPinecone } from './uploadVectorDb/uploadToPinecone.js';
import { askYouTubeQuestion } from './useraskQues/askQuestion.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('Server is running!');
});

// Step 1: User YouTube URL bhejega -> video info + transcript extract hokar Pinecone me upload hoga
app.post('/api/upload', async (req, res) => {
  try {
    const { yt_url } = req.body;
    if (!yt_url) {
      return res.status(400).json({ error: 'yt_url is required' });
    }

    const result = await uploadYouTubeToPinecone(yt_url);
    res.json(result);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Step 2: Upload complete hone ke baad user question puchega -> sirf us YT video ke basis par answer milega
app.post('/api/ask', async (req, res) => {
  try {
    const { yt_url, question, topK } = req.body;
    if (!yt_url || !question) {
      return res.status(400).json({ error: 'yt_url and question are required' });
    }

    const result = await askYouTubeQuestion(yt_url, question, topK);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Ask error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
