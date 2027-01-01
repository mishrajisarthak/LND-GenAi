# Week 3 / 01 — Memory-Enabled Coding Tutor

Run the [Week 3 app](../README.md) in `map` mode. `memory.js` exports StatelessMemory, ArrayMemory and MapMemory; only MapMemory is mounted in the application. Run `node week-3/01-memory-tutor/demonstrate.js` from `assignments` for synthetic input traces:

1. Stateless: system + current question only; follow-ups have no earlier context.
2. Shared array: B receives A's earlier synthetic turn; demonstrates unsafe shared history.
3. Map: separate arrays keyed by conversation ID; B receives only B's history.

`POST /api/tutor/chat` with `{conversationId:"chat-A",prompt:"My preferred language is JavaScript."}` returns `{conversationId,response}`. Send a follow-up with exactly the same ID. Use `chat-B` with Python to demonstrate isolation. Previous assistant messages are included so follow-ups can reference examples.

`DELETE /api/tutor/conversations/:id` returns 204 and clears only that Map entry. It is not exposed in Mongo mode. Reusing the cleared ID starts without history. Server restart discards all Map history. IDs/prompt validation and provider errors follow the [Week 3 API](../README.md).

`service.js` owns context assembly and a per-process pending-ID guard. Both user and assistant messages are appended after successful nonempty generation, so failed turns leave history unchanged. Clear during a pending turn is 409. The map remains unbounded; there is no eviction/summarization/windowing. Multiple server instances would have different Maps and independent guards. Do not use private data or deploy publicly.

Tests: `W3.01` in `tests/week3.test.js` covers all three stages, A/B preferences, previous assistant context, clear isolation, new RAM instance, invalid input, empty/failed providers and concurrent turns. `evidence/week3-http.json` contains stage traces and request/model-input evidence. Fixture recall is controlled test behaviour, not proof of live model recall quality.
