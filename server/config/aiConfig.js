import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Step 1: .env file load kar rahe hain taaki GEMINI_API_KEY mil jaye
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Sirf Gemini AI ka config return karta hai (latest @google/genai SDK).
 */
export function getGeminiConfig() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY .env file me missing hai.');
  }

  return {
    ai: new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }),
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  };
}
