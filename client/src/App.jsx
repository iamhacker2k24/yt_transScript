import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import Header from './components/Header';
import Footer from './components/Footer';
import UploadVideo from './components/UploadVideo';
import AskQuestion from './components/AskQuestion';
import {
  uploadYouTubeVideo,
  askYouTubeQuestion,
  deleteYouTubeIndex,
} from './api/ytApi';

export default function App() {
  // Video upload state
  const [ytUrl, setYtUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState('');

  // Question & Answer state
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [messages, setMessages] = useState([]);

  // Delete DB state (jab user session end kare)
  const [deleting, setDeleting] = useState(false);

  // Step 1: YouTube URL backend ko bhej kar Pinecone me upload karna
  const handleUpload = async (e) => {
    e.preventDefault();
    const trimmedUrl = ytUrl.trim();
    if (!trimmedUrl) return;

    setUploading(true);
    setUploadError('');
    setUploadResult(null);
    setMessages([]);
    setAskError('');

    try {
      const res = await uploadYouTubeVideo(trimmedUrl);
      setUploadResult(res);
    } catch (err) {
      setUploadError(
        err.response?.data?.error || err.message || 'Failed to upload YouTube video.'
      );
    } finally {
      setUploading(false);
    }
  };

  // Step 2: User ka question backend ko bhej kar Pinecone + Gemini se answer lana
  const handleAsk = async (promptText) => {
    const q = (typeof promptText === 'string' ? promptText : question).trim();
    const trimmedUrl = ytUrl.trim();
    if (!q || !trimmedUrl || asking) return;

    setAskError('');
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAsking(true);

    try {
      const res = await askYouTubeQuestion(trimmedUrl, q);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          sources: res.sources || [],
        },
      ]);
    } catch (err) {
      setAskError(
        err.response?.data?.error || err.message || 'Failed to get answer from Gemini.'
      );
    } finally {
      setAsking(false);
    }
  };

  // Step 3: Querying khatam hone par Pinecone DB delete karna aur UI reset karna
  const handleEndAndDeleteDb = async () => {
    const trimmedUrl = ytUrl.trim();
    if (!trimmedUrl || deleting) return;

    setDeleting(true);
    setAskError('');

    try {
      await deleteYouTubeIndex(trimmedUrl);
      setYtUrl('');
      setUploadResult(null);
      setUploadError('');
      setMessages([]);
      setQuestion('');
    } catch (err) {
      setAskError(
        err.response?.data?.error || err.message || 'Failed to delete Pinecone DB.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-500/10 via-zinc-950 to-zinc-950 text-zinc-100 flex flex-col">
      <Header showReset={Boolean(uploadResult)} onReset={handleEndAndDeleteDb} />

      <main
        className={`flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 flex flex-col gap-6 ${
          !uploadResult ? 'justify-center' : ''
        }`}
      >
        <UploadVideo
          ytUrl={ytUrl}
          setYtUrl={setYtUrl}
          uploading={uploading}
          uploadResult={uploadResult}
          uploadError={uploadError}
          onUpload={handleUpload}
        />

        {uploading && (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-8 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-rose-400" />
            <p className="text-sm font-medium text-white">
              Extracting transcript &amp; uploading to Pinecone...
            </p>
            <p className="text-xs text-zinc-400">
              Please wait while MiniLM generates embeddings for this video.
            </p>
          </div>
        )}

        {uploadResult && !uploading && (
          <AskQuestion
            ytUrl={ytUrl}
            question={question}
            setQuestion={setQuestion}
            asking={asking}
            deleting={deleting}
            askError={askError}
            messages={messages}
            onAsk={handleAsk}
            onEndAndDeleteDb={handleEndAndDeleteDb}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
