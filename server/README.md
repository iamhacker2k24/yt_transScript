# YouTube Transcript RAG Server (LangChain + MiniLM + Pinecone + Gemini)

End-to-end Retrieval-Augmented Generation (RAG) backend using:
- **Embeddings:** Local `Xenova/all-MiniLM-L6-v2` via `@xenova/transformers` (384 dimensions, L2-normalized)
- **Chunking & Vector Store Integration:** `@langchain/textsplitters`, `@langchain/core`, and `@langchain/pinecone`
- **Vector Database:** Pinecone (`@pinecone-database/pinecone` v5.x serverless index)
- **LLM Answers:** Google Gemini (`@google/genai` — `gemini-2.5-flash`)

---

## 1. End-to-End Architecture

```mermaid
flowchart LR
    subgraph Upload ["1. Upload / Ingestion"]
        A["Raw Text / YouTube Transcript"] --> B["RecursiveCharacterTextSplitter<br/>(chunkSize: 700, overlap: 100)"]
        B --> C["MiniLMEmbeddings<br/>(Xenova/all-MiniLM-L6-v2, 384 dims)"]
        C --> D["PineconeStore.fromDocuments<br/>(Upsert to Pinecone namespace)"]
    end

    subgraph Query ["2. Query / RAG Answer"]
        E["User Question"] --> F["MiniLMEmbeddings<br/>(Embed query -> 384 dims)"]
        F --> G["PineconeStore.fromExistingIndex<br/>(similaritySearchWithScore, topK)"]
        G --> H["Build Context Prompt"]
        H --> I["Gemini API (@google/genai)<br/>models.generateContent"]
        I --> J["Grounded Answer + Sources"]
    end
```

---

## 2. Project Structure

```text
server/
├── ai/
│   └── ai.js                      # Local MiniLM pipeline + LangChain MiniLMEmbeddings adapter
├── config/
│   ├── aiConfig.js                # Gemini client configuration (@google/genai)
│   └── pineCone.js                # Pinecone client & index auto-creation (384 dims, cosine)
├── getVideoInfo/
│   ├── ytVideo_descrip.js         # YouTube metadata scraper (axios + cheerio)
│   └── ytVideo_text.js            # YouTube transcript fetcher (youtube-transcript)
├── uploadVectorDb/
│   ├── uploadToPinecone.js        # Chunking + embedding + PineconeStore.fromDocuments
│   └── queryAndAnswer.js          # PineconeStore.fromExistingIndex + Gemini answer
├── index.js                       # Express server (/api/ingest, /api/ask)
├── .env                           # Environment variables
└── package.json
```

---

## 3. Setup & Configuration

### Step 1: Dependencies
Key packages in `package.json`:
```bash
npm install @langchain/core @langchain/textsplitters @langchain/pinecone @pinecone-database/pinecone@^5.0.2 @google/genai @xenova/transformers express cors dotenv
```

> **Important Version Note:** `@langchain/pinecone@1.0.3` requires `@pinecone-database/pinecone@^5.0.2`. Newer Pinecone SDK majors (e.g., v9.x) changed `namespace.upsert(...)` to expect `{ records: [...] }`, which breaks `PineconeStore.fromDocuments`.

### Step 2: Environment Variables (`server/.env`)
```env
PORT=5000

# Pinecone
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX=yt-transcripts
PINECONE_CLOUD=aws
PINECONE_REGION=us-east-1

# Gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

### Step 3: Pinecone Index Requirements
If creating the index manually in the Pinecone dashboard (or letting `config/pineCone.js` auto-create it):
- **Index Type:** Standard custom-vector index (**Bring your own vectors** — do **not** use an integrated embedding / document-schema index)
- **Dimensions:** `384` (must match `Xenova/all-MiniLM-L6-v2`)
- **Metric:** `cosine` (matches `normalize: true` in `ai/ai.js`)
- **Index Name Rules:** Lowercase alphanumeric characters and hyphens (`a-z`, `0-9`, `-`) only

---

## 4. Step-by-Step: Upload Flow (`uploadToPinecone.js`)

1. **Load Pinecone Index (`config/pineCone.js`):**
   - Calls `pc.listIndexes()` to check if `PINECONE_INDEX` exists.
   - If missing, calls `pc.createIndex({ name, dimension: 384, metric: 'cosine', spec: { serverless: { cloud, region } }, waitUntilReady: true })`.
   - Returns `pc.index(indexName)`.

2. **Split Text into Chunks (`@langchain/textsplitters`):**
   - `all-MiniLM-L6-v2` has a **256-token** context window, so text is split using:
     ```js
     const splitter = new RecursiveCharacterTextSplitter({
       chunkSize: 700,
       chunkOverlap: 100,
     });
     ```
   - Each chunk is wrapped in a LangChain `Document` with `pageContent` and `metadata` (e.g., `source`, `chunkIndex`).

3. **Embed & Upsert (`PineconeStore.fromDocuments`):**
   - `PineconeStore.fromDocuments(docs, minilmEmbeddings, { pineconeIndex, namespace })` calls `minilmEmbeddings.embedDocuments(...)` to generate 384-dim vectors and batch-upserts them into the target Pinecone `namespace`.

### Run Upload Standalone
From `server/`:
```bash
node uploadVectorDb/uploadToPinecone.js
```

### Run Upload via API
```bash
curl -X POST http://localhost:5000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"yt_url": "https://youtu.be/YOUR_VIDEO_ID"}'
```

---

## 5. Step-by-Step: Query & Answer Flow (`queryAndAnswer.js`)

1. **Connect to Existing Index (`PineconeStore.fromExistingIndex`):**
   ```js
   const vectorStore = await PineconeStore.fromExistingIndex(minilmEmbeddings, {
     pineconeIndex,
     ...(videoId ? { namespace: videoId } : {}),
   });
   ```
   > **Note:** Always use the **same** `minilmEmbeddings` model and matching `namespace` used during upload.

2. **Similarity Search:**
   - `vectorStore.similaritySearchWithScore(question, topK)` embeds the question into a 384-dim vector and retrieves the top `k` (default `5`) most similar chunks with cosine similarity scores.

3. **Generate Grounded Answer with Gemini (`@google/genai`):**
   - `config/aiConfig.js` initializes `new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })`.
   - Retrieved chunks are formatted into a context block and sent to Gemini:
     ```js
     const response = await ai.models.generateContent({
       model, // e.g. 'gemini-2.5-flash'
       contents: prompt,
     });
     ```
   - Returns `{ answer: response.text, sources }`.

### Run Query via API
Start the server (`npm run dev` or `npm start` in `server/`), then send:
```bash
curl -X POST http://localhost:5000/api/ask \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the main topic?",
    "videoId": "paragraphs-demo",
    "topK": 5
  }'
```

---

## 6. Common Errors & Fixes

| Error | Cause | Fix |
| :--- | :--- | :--- |
| `injected env (0) from .env` | Running `node` from a subfolder (e.g. `server/ai`) with plain `dotenv.config()` | Config files resolve `../.env` via `import.meta.url` so `server/.env` always loads |
| `PineconeArgumentError: Must pass in at least 1 record to upsert` | `@pinecone-database/pinecone` v9+ installed with `@langchain/pinecone@1.0.3` | Install `@pinecone-database/pinecone@^5.0.2` |
| `PineconeBadRequestError: This index has a document schema...` | Index was created with integrated embedding / document schema | Create a **standard custom-vector** index (`dimension: 384`, `metric: 'cosine'`) |
| `PineconeArgumentError: You must pass a non-empty string for cloud` | `PINECONE_CLOUD` in `.env` is blank | Set `PINECONE_CLOUD=aws` and `PINECONE_REGION=us-east-1` (or rely on fallback) |
| `PineconeNotFoundError: ... HTTP status 404` | `PINECONE_INDEX` name doesn't exist in your Pinecone project | Match `PINECONE_INDEX` in `.env` or let `getPineconeIndex()` auto-create it |
