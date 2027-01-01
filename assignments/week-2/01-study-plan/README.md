# Week 2 / 01 — Personalized AI Study Plan Generator

Run the [Week 2 app](../README.md), choose **01 · Study plans**. The goal form starts with synthetic React / Hooks, Routing, Redux / Beginner / 1.5 hours per day / deadline four UTC calendar days ahead. Creating the goal is explicit; no seed data is written on startup.

## API

| Method | Route | Body / result |
| --- | --- | --- |
| POST | `/api/goals` | `{subject,topics:[string],deadline:"YYYY-MM-DD",hoursPerDay:number,proficiency}` → saved goal, 201 |
| GET | `/api/goals` | saved goals |
| PATCH | `/api/goals/:id` | same full goal fields → updated goal/version |
| POST | `/api/plans/preview` | `{goalId}` → `{goalId,days,availableHours,goalVersion,generatedPlan}`, 200 |
| POST | `/api/plans/confirm` | `{goalId,goalVersion,generatedPlan}` → saved plan with `source:"ai"`, 201 |
| GET | `/api/plans?goalId=...` | saved plans for the selected goal |

Proficiency: Beginner/Intermediate/Advanced; 1–30 nonblank topics; hours 0.5–24. Inclusive UTC date calculation occurs in JavaScript. Today is day 1; reject past deadlines or windows over 30 days. With four days ahead and 1.5 hours/day, the result is five days / 7.5 hours. Preview fetches all context from the saved MongoDB goal; client-supplied time budgets are ignored. Prompt contains proficiency, topics, deadline and budget, asks for practice/revision and day-wise time allocations.

Preview/regenerate performs no plan write. Confirm accepts a student-approved editable draft (1–50,000 characters), compares `goalVersion` to `updatedAt`, rechecks the current calendar window, and saves without another model call. Edited goals invalidate prior previews with 409. Source `ai` indicates origin of the draft, not independent verification of edited text. The UI discards previews when a goal is changed or selected.

JavaScript enforces dates, IDs, budget calculation, draft limits and version checks. The LLM proposes the actual learning schedule; a person must check allocations and content. Repeated confirmations can create separate plans. Goal-edit/confirm writes are not a database transaction; do not run concurrent clients while evaluating this local classroom app.

Tests/evidence: `tests/week2.test.js` scenarios `W2.01` cover inclusive dates, preview/regenerate counts, confirmation, stale version, invalid/past/long deadlines, invalid IDs, empty/error provider outputs; `evidence/week2-http.json` includes requests, model inputs and database records. Browser evidence covers form creation, editable preview, confirm, refresh and provider failure. Fixture output is not live Gemini evidence.
