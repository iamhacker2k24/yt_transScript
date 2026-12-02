import { pipeline } from '@xenova/transformers';
// Embeddings: LangChain ka base blueprint — isko extend karke hum apna local MiniLM model PineconeStore se jodte hain
import { Embeddings } from '@langchain/core/embeddings';

// Load the model once (downloads ~90MB on first run)
const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

    export async function getEmbedding(text) {
        const output = await extractor(text, {
            pooling: 'mean',      // mean pooling → one vector per sentence
            normalize: true       // L2-normalize (required for cosine similarity)
        });
        return Array.from(output.data); // Float32Array → plain JS array (384 dims)
    }

// const vec = await getEmbedding("Hello, world! ");
// console.log(vec)
// console.log(vec.length); // 384S

export class MiniLMEmbeddings extends Embeddings {
    async embedDocuments(texts) {
        const vectors = [];
        for (const text of texts) {
            vectors.push(await getEmbedding(text));
        }
        return vectors;
    }
    async embedQuery(text) {
        return getEmbedding(text);
    }
}

export const minilmEmbeddings = new MiniLMEmbeddings();