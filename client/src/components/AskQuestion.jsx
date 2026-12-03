import { useEffect, useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Trash2,
} from 'lucide-react';

const QUICK_PROMPTS = [
  'Summarize this video in bullet points',
  'What are the key takeaways?',
  'Explain the main concept discussed',
];

export default function AskQuestion({
  ytUrl,
  question,
  setQuestion,
  asking,
  deleting,
  askError,
  messages,
  onAsk,
  onEndAndDeleteDb,
}) {
  // expandedSources: track karta hai ki kis AI answer ke niche matched chunks open hain
  const [expandedSources, setExpandedSources] = useState({});

  // chatEndRef: naya message aane par chat ko automatically niche scroll karne ke liye
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, asking]);

  const toggleSources = (idx) => {
    setExpandedSources((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/60 backdrop-blur-sm p-5 sm:p-6 shadow-2xl shadow-black/40 flex flex-col gap-5">
      {/* Top Bar: Title + End & Delete DB Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">
              Ask Anything About This Video
            </h2>
            <p className="text-xs text-zinc-400">
              Answers are grounded strictly in the indexed transcript
            </p>
          </div>
        </div>

        {/* Jab user ka kaam ho jaye to is button se Pinecone DB delete karke session end karega */}
        <button
          type="button"
          onClick={onEndAndDeleteDb}
          disabled={deleting || asking}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-300 hover:text-red-200 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {deleting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Deleting DB...
            </>
          ) : (
            <>
              <Trash2 className="w-3.5 h-3.5" />
              End &amp; Delete DB
            </>
          )}
        </button>
      </div>

      {/* Quick Prompts: Jab tak koi message nahi hai tab tak beginner-friendly suggestion buttons dikhao */}
      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              disabled={!ytUrl.trim() || asking || deleting}
              onClick={() => onAsk(qp)}
              className="text-xs px-3.5 py-2 rounded-full border border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-indigo-500/15 hover:border-indigo-500/40 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {qp}
            </button>
          ))}
        </div>
      )}

      {/* Chat Messages Area: custom-scrollbar se dark sleek scroll bar milta hai */}
      {messages.length > 0 && (
        <div className="custom-scrollbar space-y-4 max-h-[420px] overflow-y-auto pr-2">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-br-sm shadow-lg shadow-indigo-500/15'
                    : 'bg-zinc-950/90 border border-white/[0.08] text-zinc-200 rounded-bl-sm'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-indigo-400 mb-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Gemini Answer
                  </div>
                )}
                {msg.text}

                {/* Matched Transcript Chunks: Pinecone se jo top chunks mile unhe toggle karke dekh sakte hain */}
                {msg.role === 'assistant' && msg.sources?.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => toggleSources(idx)}
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                    >
                      {expandedSources[idx] ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                      View {msg.sources.length} matched transcript chunks
                    </button>

                    {expandedSources[idx] && (
                      <div className="mt-2.5 space-y-2">
                        {msg.sources.map((src, sIdx) => (
                          <div
                            key={sIdx}
                            className="rounded-xl bg-zinc-900/90 border border-white/[0.06] p-3 text-xs text-zinc-400"
                          >
                            <div className="flex justify-between text-[11px] text-zinc-500 mb-1">
                              <span>Chunk #{sIdx + 1}</span>
                              <span className="font-mono">
                                score: {src.score?.toFixed(3)}
                              </span>
                            </div>
                            <p className="text-zinc-300 leading-relaxed">
                              {src.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {asking && (
            <div className="flex items-center gap-2 text-xs text-zinc-400 px-1">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              Searching Pinecone &amp; generating answer with Gemini...
            </div>
          )}

          {/* Auto-scroll anchor */}
          <div ref={chatEndRef} />
        </div>
      )}

      {askError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 text-sm text-red-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{askError}</span>
        </div>
      )}

      {/* Question Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAsk();
        }}
        className="flex items-center gap-2 rounded-xl bg-zinc-950/90 border border-white/10 p-1.5 focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/15 transition"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about this YouTube video..."
          disabled={!ytUrl.trim() || asking || deleting}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!ytUrl.trim() || !question.trim() || asking || deleting}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-sm font-medium text-white transition cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          Ask
        </button>
      </form>
    </section>
  );
}
