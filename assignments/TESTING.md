# Verification

Run commands from `assignments` with Node 22.20+:

```text
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
node week-3/01-memory-tutor/demonstrate.js
npm run test:live
```

`npm test` uses Node's test runner, actual HTTP servers and a real temporary MongoDB process downloaded by mongodb-memory-server. First run needs network and disk space for the test binary; it does not require a configured database or API key. Tests run sequentially and use synthetic fixtures. Mongoose validation, queries, ordering, indexing, persistence and process restart exercise actual MongoDB behaviour.

`npm run test:browser` uses headless Chromium against production React builds, three local servers (Week 2, Week 3 Map, Week 3 Mongo), and a real temporary DB. It checks interactive creation/selection, preview/confirmation, saved histories, draft approval, stable UUIDs, New Chat, switching, pending controls, failed responses and mobile overflow. Screenshots have a synthetic-fixture banner. It records request bodies and uncaught page errors; no actual user or credential data is included.

## Recorded results

- Production build: both weekly apps passed.
- API/database tests: final run 33 passed, 0 failed, no Mongoose deprecation warnings. Evidence includes 55 Week 2 and 33 Week 3 HTTP requests.
- Browser tests: 26 checks passed with 56 observed API requests; no uncaught page errors. See `evidence/browser/results.json`. Both apps had no horizontal overflow at a 390px viewport; approved feedback and mobile screenshots were visually inspected.
- Dependency audit after patched MongoDB dependency upgrades: zero reported vulnerabilities in the new workspace installation. The historical Week 1 dependencies were not re-audited or changed.
- Live Gemini invocation/response quality: **not verified**. `npm run test:live` was attempted and exited with the explicit missing GEMINI_API_KEY/MONGODB_URI message before any provider call.

## Coverage and evidence map

| Assignment | Tests | Evidence |
| --- | --- | --- |
| W2.01 | UTC inclusive/calendar edge cases, no-write preview/regenerate, confirmation, stale goal, validation, provider failures | `evidence/week2-http.json` |
| W2.02 | saved levels/count context, correct/incorrect/adversarial inputs, invalid/missing profiles, no-write failures, persisted history | `evidence/week2-http.json` |
| W2.03 | rubric grounding/input separation, summary-only/code, explicit edited approval, repeat 409, bad references, failures, retrieval | `evidence/week2-http.json` |
| W3.01 | stateless/array/Map inputs, A/B isolation, assistant history, clear, RAM reset, invalid/error turns, concurrent requests | `evidence/week3-http.json` |
| W3.02 | stable UUIDs, distinct New Chat, switching, pending controls, errors, clear, refresh loss | `evidence/browser/results.json` and PNGs |
| W3.03 | counts/title, history transformation/order/index, isolation, list, Node process restart, failure handling | `evidence/week3-http.json`, Mongo-mode browser check |

Fixture semantic responses are deliberately not used to assert live model truthfulness, difficulty quality, prompt-injection resistance or time allocation. Those tests verify the supplied context, system instructions and app state transitions. Before claiming the full instructor submission checklist: configure a real key and local URI in `week-2/.env`, run `npm run test:live`, inspect `evidence/live-http.json`, then manually assess generated plans/questions/evaluations/reviews. The live script creates a fresh synthetic database and never automatically approves instructor feedback or drops data.

Known limits: standalone multi-write partial failure, per-process concurrency guards, unbounded context/RAM, no authentication/ownership, no duplicate-confirm idempotency. These are classroom limitations, not verified production properties. See DATABASE.md and the assignment READMEs.
