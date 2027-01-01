# Week 3 / 03 — Persistent AI Conversation History

Run the [Week 3 app](../README.md) in `mongo` mode with local MongoDB. It replaces the Map with `MongoMemory`; the chat contract is unchanged.

| Method | Route | Result |
| --- | --- | --- |
| POST | `/api/tutor/chat` or `/api/ai/chat` | `{conversationId,prompt}` → `{conversationId,response}` |
| GET | `/api/conversations` | `[{id,title,updatedAt}]`, most recently active first |
| GET | `/api/conversations/:id/messages` | `{conversationId,messages:[{role,content}]}` chronological; unknown ID 404 |

Conversation `_id` is the string client ID, title is the first successful prompt truncated to 100 characters, and Mongoose manages timestamps. Messages have ObjectID `_id`, matching string reference, `user`/`assistant` role, content and timestamps. Compound index: `{conversationId:1,createdAt:1,_id:1}`.

History query filters by ID, sorts `createdAt` then `_id`, selects role/content, calls `lean()` and maps away database fields. The resulting chronological messages are explicitly passed to LangChain before the current question; saved records alone do not give the model memory. Retrieval/list APIs do not invoke a model.

After successful generation, metadata is upserted using `$setOnInsert` for the original title. The ordered user/assistant pair is inserted, and both awaited operations complete before an HTTP 200 is returned. Failed model calls do not create metadata/messages. Database errors return 500, never false success.

These writes are **not atomic** on standalone MongoDB: a write failure after metadata upsert or during ordered inserts can leave metadata or a partial pair. No automatic retry is made that would silently duplicate a turn. The pending-ID guard covers one process only; multiple writers require coordinated concurrency and transaction design. IDs are not authorization, references are not enforced foreign keys, context grows without a bound, and deletes are intentionally absent in this milestone.

Tests: `W3.03` in `tests/week3.test.js` verifies document counts, original title, isolation, chronological history, list order, unknown IDs, real Node process restart with the same DB, provider failure without writes, equal-timestamp ordering/index, and database unavailability. `evidence/week3-http.json` includes actual synthetic DB records and transformed model requests. Browser Mongo mode restores saved chat after refresh. Model output in these tests is a fixture, not Gemini.
