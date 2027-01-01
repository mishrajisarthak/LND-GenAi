# Week 2 — Learning workspace

One React/Express application with three separately labeled assignments. Shared model invocation and validation live in `../shared`; each assignment has its own models, routes, prompt and React view. These are independent mini-app modules rather than a copy of the instructor's StudyPilot solution. StudyGoal/StudyPlan retain the course fields and 50,000-character plan limit.

## Run

From `assignments`: `npm ci`, then `npm run build`. Copy `week-2/.env.example` to `week-2/.env`, set a Gemini key and a local MongoDB URI, then run `npm run start:week2`. Open <http://127.0.0.1:3002>. The server binds to 127.0.0.1 only. MongoDB must already be running; for a local Docker installation: `docker run --name lnd-mongo -p 127.0.0.1:27017:27017 -d mongo:8`. Do not expose the application publicly.

`GEMINI_MODEL` defaults to the instructor's `gemini-3.5-flash-lite`; set another supported Gemini model if your account requires it. Model availability and live output quality are not verified by fixture tests. Startup fails clearly when configuration or MongoDB is missing.

## Assignment entry points

- [01 Study plan](01-study-plan/README.md): saved goals, edit, nonpersisting preview, editable confirmation, saved plans.
- [02 Interview workspace](02-interview-workspace/README.md): saved profiles, practice questions, answer evaluation and feedback history.
- [03 Project reviewer](03-project-reviewer/README.md): saved rubrics, synthetic evidence, draft reviews and explicit instructor approval.

All text is rendered through React as text; model output is never executed or treated as HTML. Loading disables the current workspace's forms and selection. Error messages remain visible and failed generations do not create output records. Tab switches discard unsaved local form/preview state; saved database records remain.

## HTTP conventions

JSON request/response bodies. IDs are 24-character MongoDB hexadecimal ObjectIDs. Body limit 128 KB. Text limits and allowed enums are checked before writes/provider calls. Success uses 200/201; malformed input 400, missing references 404, stale preview/repeat approval 409, provider/empty/oversized answer 502, database failure 500. Cross-origin requests are rejected with 403. No authentication is implemented: localhost and synthetic single-user data only.

Tests: from `assignments`, run `npm test`, then `npm run test:browser` after `npx playwright install chromium`. See [verification details](../TESTING.md).
