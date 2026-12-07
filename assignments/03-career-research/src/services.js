import 'dotenv/config';
import { ChatGoogle } from '@langchain/google';
import { createSearch } from './search.js';

export function createLiveServices() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  if (!apiKey) throw new Error('Set GEMINI_API_KEY in .env before starting the server.');

  return {
    modelName,
    model: new ChatGoogle({ apiKey, model: modelName, maxRetries: 1 }),
    search: createSearch(),
  };
}
