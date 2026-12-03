import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Database,
  Link2,
  Layers,
} from 'lucide-react';

export default function UploadVideo({
  ytUrl,
  setYtUrl,
  uploading,
  uploadResult,
  uploadError,
  onUpload,
}) {
  return (
    <section className="w-full space-y-5">
      {!uploadResult && (
        <div className="text-center space-y-2.5 mb-6">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
            YouTube Video Q&amp;A
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Chat with any YouTube video
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Paste a YouTube link below to index its transcript into Pinecone and
            ask questions powered by Gemini.
          </p>
        </div>
      )}

      <form
        onSubmit={onUpload}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl bg-zinc-900/80 border border-white/10 p-2 shadow-2xl shadow-black/40 focus-within:border-rose-500/50 focus-within:ring-2 focus-within:ring-rose-500/15 transition"
      >
        <div className="flex items-center gap-3 flex-1 px-3">
          <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
          <input
            type="url"
            required
            value={ytUrl}
            onChange={(e) => setYtUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
            className="w-full bg-transparent py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none"
            disabled={uploading}
          />
        </div>
        <button
          type="submit"
          disabled={uploading || !ytUrl.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-rose-500/20 transition cursor-pointer shrink-0"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Indexing...
            </>
          ) : (
            <>
              Analyze Video
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {uploadError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 p-3.5 text-sm text-red-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {uploadResult && (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 font-medium text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadResult.message}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl bg-zinc-950/70 px-3.5 py-2.5 border border-white/[0.06]">
              <span className="text-zinc-500 block mb-0.5">Video Title</span>
              <span className="font-medium text-zinc-100 line-clamp-1">
                {uploadResult.title}
              </span>
            </div>
            <div className="rounded-xl bg-zinc-950/70 px-3.5 py-2.5 border border-white/[0.06]">
              <span className="text-zinc-500 block mb-0.5">Pinecone Index</span>
              <span className="font-mono text-emerald-300 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{uploadResult.indexName}</span>
              </span>
            </div>
            <div className="rounded-xl bg-zinc-950/70 px-3.5 py-2.5 border border-white/[0.06]">
              <span className="text-zinc-500 block mb-0.5">Chunks Stored</span>
              <span className="font-medium text-zinc-100 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-zinc-400" />
                {uploadResult.chunksUploaded} chunks
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
