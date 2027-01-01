# Week 3 — Conversation memory milestones

This application preserves independently evaluable stages: [01 tutor memory](01-memory-tutor/README.md), [02 React multi-chat UI](02-multi-chat/README.md), and [03 MongoDB persistence](03-persistent-memory/README.md).

## Run

From `assignments`, run `npm ci` and `npm run build`. Copy `week-3/.env.example` to `week-3/.env` and set `GEMINI_API_KEY`. The default model follows the course (`gemini-3.5-flash-lite`) and can be changed with `GEMINI_MODEL` according to account availability.

- Assignments 01/02: `MEMORY_MODE=map`, then `npm run start:week3`. No MongoDB required.
- Assignment 03: run local MongoDB, set `MEMORY_MODE=mongo` and `MONGODB_URI`, then `npm run start:week3`.

Open <http://127.0.0.1:3003>. Stop the server before changing modes. It binds to localhost; do not expose it publicly. The UI reads `/api/health` and labels the actual memory mode. No browser localStorage is used.

All modes use `POST /api/tutor/chat` (alias `/api/ai/chat`) with `{conversationId,prompt}` → `{conversationId,response}`. ID: 1–100 letters/digits/hyphens/underscores; prompt 1–10,000 characters. Statuses: 400 invalid, 409 pending turn, 502 model failure/empty output, 500 storage failure. No failed generation is stored. Same-ID concurrent chat/clear requests are rejected while a turn runs in this server process; different IDs can proceed.

The system prompt stays separate. Context is system → matching prior user/assistant turns → current user question exactly once. History updates happen only after successful nonempty generation. IDs partition context; they do not establish authentication or ownership. This is a local synthetic-data classroom app.

`npm test` and `npm run test:browser` run from `assignments`. Evidence records model inputs and database records using synthetic fixtures. `node week-3/01-memory-tutor/demonstrate.js` prints the three memory stages without any API key. See [TESTING.md](../TESTING.md) for live checks and limitations.
