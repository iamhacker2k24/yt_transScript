import { Play, RotateCcw } from 'lucide-react';

export default function Header({ showReset, onReset }) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-zinc-950/75 backdrop-blur-xl">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-white">
              YT Transcript AI
            </h1>
            <p className="text-[11px] text-zinc-400">
              MiniLM &bull; Pinecone &bull; Gemini
            </p>
          </div>
        </div>

        {showReset && (
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Video
          </button>
        )}
      </div>
    </header>
  );
}
