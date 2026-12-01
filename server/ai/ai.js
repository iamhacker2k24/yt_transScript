import { pipeline } from '@xenova/transformers';

// Load the model once (downloads ~90MB on first run)
const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

async function getEmbedding(text) {
    const output = await extractor(text, {
        pooling: 'mean',      // mean pooling → one vector per sentence
        normalize: true       // L2-normalize (required for cosine similarity)
    });
    return Array.from(output.data); // Float32Array → plain JS array (384 dims)
}

const vec = await getEmbedding("Hello, world! ");
console.log(vec)
console.log(vec.length); // 384S