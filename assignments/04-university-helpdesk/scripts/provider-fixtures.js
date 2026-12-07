import assert from 'node:assert/strict';

const sources = [
  { match: /frontend/i, path: 'india/frontend', title: 'Frontend role sample', content: 'An India-based junior frontend role asks for React, TypeScript, accessibility and browser testing.' },
  { match: /AI engineer/i, path: 'india/ai', title: 'AI engineering role sample', content: 'An entry-level India posting asks for Python, evaluation basics and a small deployed ML application.' },
  { match: /Singapore/i, path: 'singapore/backend', title: 'Singapore backend role sample', content: 'A junior Singapore role asks for Node.js, SQL, REST APIs and automated tests.' },
  { match: /Vivobook/i, path: 'india/vivobook', title: 'Retail listing sample', content: 'A fictional India listing shows one ASUS Vivobook variant at INR 57,999.' },
  { match: /backend/i, path: 'india/backend', title: 'Backend role sample', content: 'A junior India posting asks for Node.js, SQL, REST API design and Docker.' },
];

function tavilyReply(query) {
  if (query === 'fixture: no search results') return { query, results: [] };
  const source = sources.find(({ match }) => match.test(query));
  assert.ok(source, `Unexpected fixture search query: ${query}`);
  const { path, title, content } = source;
  return { query, results: [{ url: `https://example.com/${path}`, title, content, score: 0.99 }] };
}

// Stub the remote transports. The SDK, ChatGoogle, Tavily integration and agent tool loop run normally.
export function installProviderFixtures() {
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, {
    GEMINI_API_KEY: 'local-fixture-only', GEMINI_MODEL: 'gemini-3.5-flash-lite',
    TAVILY_API_KEY: 'local-fixture-only', LANGSMITH_TRACING: 'false', LANGCHAIN_TRACING_V2: 'false',
  });
  let scenario;
  let providerCalls = 0;
  let fixtureError;
  let toolCalls;

  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.hostname === '127.0.0.1') return originalFetch(request);
    providerCalls += 1;

    try {
      const data = await request.json();
      if (url.hostname === 'api.tavily.com') return Response.json(tavilyReply(data.query));
      assert.equal(url.hostname, 'generativelanguage.googleapis.com');
      assert.match(url.pathname, /:generateContent$/);
      const messages = data.contents.flatMap(({ parts }) => parts);
      const inputText = messages.find(({ text }) => text)?.text;
      const userInput = JSON.parse(inputText);
      const outputs = messages.flatMap(({ functionResponse }) => {
        if (!functionResponse) return [];
        const { name, response } = functionResponse;
        toolCalls.add(name);
        return [typeof response.result === 'string' ? JSON.parse(response.result) : response.result];
      });

      const next = scenario.tools?.[outputs.length];
      const declarations = data.tools?.flatMap((tool) => tool.functionDeclarations ?? []) ?? [];
      let part;
      if (next) {
        assert.ok(declarations.some(({ name }) => name === next.name), `Tool ${next.name} was not registered`);
        part = { functionCall: { name: next.name, args: next.args } };
      } else {
        const text = typeof scenario.reply === 'function' ? scenario.reply(outputs, userInput) : scenario.reply;
        assert.equal(typeof text, 'string', 'Unexpected call after a validation failure');
        part = { text };
      }
      return Response.json({ candidates: [{ index: 0, finishReason: 'STOP', content: { role: 'model', parts: [part] } }] });
    } catch (error) {
      fixtureError = error;
      return Response.json({ error: { code: 400, message: 'Fixture verification failed', status: 'INVALID_ARGUMENT' } }, { status: 400 });
    }
  };

  return {
    begin(test) {
      scenario = test;
      providerCalls = 0;
      fixtureError = undefined;
      toolCalls = new Set();
    },
    verify() {
      if (fixtureError) throw fixtureError;
      if (scenario.status === 400) assert.equal(providerCalls, 0, 'Invalid request invoked a provider');
      else assert.ok(providerCalls > 0, 'No provider request was observed');
      assert.deepEqual([...toolCalls].sort(), [...new Set(scenario.tools?.map(({ name }) => name))].sort());
    },
    restore() {
      globalThis.fetch = originalFetch;
    },
  };
}
