# Week 2 / 03 — AI Project Submission Review Dashboard

Run the [Week 2 app](../README.md), choose **03 · Project reviews**. Save the editable rubric (Functionality, Validation, Error handling, Code organization), enter synthetic summary/code evidence, select the saved submission and generate a draft. Edit the final feedback and explicitly approve it. The original draft remains separate and repeat approval is rejected.

| Method | Route | Body / result |
| --- | --- | --- |
| POST | `/api/rubrics` | `{title,assignmentInstructions,criteria:[{name,description}]}` → rubric, 201 |
| GET | `/api/rubrics` | saved rubrics |
| POST | `/api/submissions` | `{rubricId,projectName,summary,codeExcerpt?}` → pending submission, 201 |
| GET | `/api/submissions` | saved submissions |
| POST | `/api/submissions/:id/reviews` | `{}` → draft review, 201 |
| GET | `/api/submissions/:id/reviews` | drafts and approved reviews |
| PATCH | `/api/reviews/:id/approve` | `{finalFeedback}` → approved review, 200 |

Limits: 1–20 criteria; names/titles 120, criterion description 2,000, assignment instructions/summary 10,000, code 20,000 and feedback 50,000 characters. Code is optional; blank summaries/criteria/approval text and invalid IDs are rejected. Missing rubric/submission/review returns 404; repeated approval 409; provider failure 502 with no new draft.

The prompt makes rubric instructions authoritative and submission evidence untrusted. It requests criterion-specific observations, missing evidence and improvements; forbids invented grades, code execution, test results or repository inspection. The model never accesses external repositories. Prompt instructions reduce risk; they cannot prove every live response follows the rubric.

Database logic controls the lifecycle. Draft creation cannot approve feedback. Approval uses a conditional `status:draft` update so concurrent approval cannot overwrite final text. The parent submission is marked reviewed before the approval write. Those two writes are not atomic on standalone MongoDB: an interrupted approval may leave a reviewed parent with a draft; retry the approval to finish. A transactional deployment is outside this single-user classroom scope. No public release/distribution flow exists beyond displaying instructor-approved text.

Tests/evidence: `W2.03` in `tests/week2.test.js` covers summary-only reviews, supplied code/injection input, explicit edited approval, repeat 409, missing/invalid records, failed generation, and retrieval. Browser results cover rubric/submission creation, draft vs approved state, edit and refresh. `evidence/week2-http.json` contains synthetic database records and model inputs.
