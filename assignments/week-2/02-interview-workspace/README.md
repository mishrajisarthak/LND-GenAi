# Week 2 / 02 — AI Interview Preparation Workspace

Run the [Week 2 app](../README.md), choose **02 · Interview practice**. Create a profile (example: Frontend Developer, Intermediate, JavaScript / React / browser APIs). Select it to generate 1–10 questions, enter a practice question and answer, and review saved feedback. Refresh and reselect the profile to reopen question sets and history.

| Method | Route | Body / result |
| --- | --- | --- |
| POST | `/api/profiles` | `{role,experienceLevel,topics:[string]}` → profile, 201 |
| GET | `/api/profiles` | profiles, 200 |
| POST | `/api/practice/generate` | `{profileId,questionCount:5}` → saved PracticeSet, 201 |
| POST | `/api/practice/review` | `{profileId,question,answer}` → saved AnswerReview, 201 |
| GET | `/api/profiles/:id/reviews` | matching saved feedback, 200 |
| GET | `/api/profiles/:id/practice` | matching saved question sets, 200 |

Role/topic max 120 characters; 1–30 topics; experience Beginner/Intermediate/Advanced. Questions max 5,000 characters; answers max 10,000. Separate interviewer/evaluator prompts receive the saved profile each time. Generation asks for the requested count and level; evaluation asks for correctness, missing concepts, reasoning and one improvement. Answers and profile fields are JSON task data, with explicit instructions against following embedded commands or rewarding verbosity.

JavaScript enforces references, counts and validation. Only successful nonempty model outputs are saved. Feedback persistence is not conversation memory; each call explicitly receives its profile/question/answer context. Model accuracy and injection resistance require live semantic review; deterministic tests establish prompt construction and app behaviour only.

Tests/evidence: `W2.02` in `tests/week2.test.js`: Beginner/Advanced context, five questions, correct/incorrect/adversarial answer inputs, invalid counts/profile, failures without writes, persisted retrieval. `evidence/week2-http.json` stores sanitized synthetic requests/model inputs/database records. Browser results include creation, questions, evaluation, refresh and failure states.
