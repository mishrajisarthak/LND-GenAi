import { TavilySearch } from '@langchain/tavily';
import { z } from 'zod';
import { loggedTool } from './agents.js';
import { nonBlank } from './http.js';

export const searchName = 'tavily_search';

export function createSearch() {
  let search;
  return ({ query }) => {
    if (!process.env.TAVILY_API_KEY?.trim()) throw new Error('Tavily is not configured');
    search ??= new TavilySearch({ maxResults: 5, topic: 'general', searchDepth: 'basic' });
    return search.invoke({ query });
  };
}

export function researchTool(assignment, search, description) {
  return loggedTool(assignment, {
    name: searchName,
    description,
    schema: z.object({ query: nonBlank.max(400).describe('Concise search query without personal information') }),
  }, async ({ query }) => {
    try {
      const payload = await search({ query });
      const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
      const results = (data?.results ?? []).filter((row) => {
        try {
          return ['https:', 'http:'].includes(new URL(row.url).protocol) && Boolean(row.content?.trim());
        } catch {
          return false;
        }
      }).map(({ url, title, content }) => ({ url, title, content }));
      return { results };
    } catch {
      return { results: [], unavailable: true };
    }
  });
}

export function searchEvidence(messages) {
  const searches = messages.filter((message) => message.type === 'tool' && message.name === searchName);
  const urls = new Set();
  for (const { content } of searches) {
    try {
      for (const row of JSON.parse(content).results ?? []) urls.add(row.url);
    } catch {
      // An invalid or failed tool call supplies no usable sources.
    }
  }
  return { attempted: searches.length > 0, urls: [...urls] };
}

export function withSources(text, urls) {
  const allowed = new Set(urls);
  const cited = new Set();
  const answer = text.replace(/https?:\/\/[^\s<>"'\])]+/gi, (link) => {
    const url = link.replace(/[.,;!?]+$/, '');
    if (!allowed.has(url)) return '[source unavailable]';
    cited.add(url);
    return link;
  });
  if (cited.size || !urls.length) return answer;
  return `${answer}\n\nRetrieved sources\n${urls.map((url) => `- ${url}`).join('\n')}`;
}
