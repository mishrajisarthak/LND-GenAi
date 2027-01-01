# Database

Use separate local databases for Weeks 2 and 3 (`lnd_week2`, `lnd_week3`). Tests launch an actual disposable MongoDB process; they do not connect to, drop or migrate a user's database. Live smoke creates a fresh synthetic database name and leaves it for inspection. No migration/deletion operation is included.

| Entity | Fields and references |
| --- | --- |
| StudyGoal | subject, topics, deadline, hoursPerDay, proficiency, status; timestamps |
| StudyPlan | goalId → StudyGoal, title, generatedPlan ≤50,000, source, tasks; timestamps |
| InterviewProfile | role, experienceLevel, topics; timestamps |
| PracticeSet | profileId → InterviewProfile, questionsText; timestamps |
| AnswerReview | profileId → InterviewProfile, question, answer, feedback; timestamps |
| Rubric | title, criteria[{name,description}], assignmentInstructions; timestamps |
| Submission | rubricId → Rubric, projectName, summary, codeExcerpt, pending/reviewed; timestamps |
| Review | submissionId → Submission, draftFeedback, optional finalFeedback, draft/approved; timestamps |
| Conversation | string _id, initial title ≤100, createdAt, updatedAt |
| Message | ObjectID _id, string conversationId → Conversation, user/assistant role, content, timestamps |

Mongoose schema validation protects individual writes; route validation handles required nonempty topic/criteria arrays and reference existence before model invocation. References are not database-enforced foreign keys. Generated text is always nonempty and at most 50,000 characters before persistence. No manual/external writes are supported through the UI.

Indexes: standard unique `_id` indexes for each collection, plus Message `{conversationId:1,createdAt:1,_id:1}` for isolated chronological retrieval. List queries sort latest metadata activity first; equal timestamps use IDs for a stable tie-breaker in chat history.

Standalone MongoDB does not make cross-document writes atomic. Tutor metadata upsert then ordered pair insertion can fail partly; approval's parent-status update then conditional review update can fail partly. Return 500 on write failure; never present it as a successful completed operation. Do not blindly retry an ambiguous chat write: inspect synthetic records first. Retry a draft approval to complete a partially updated parent. Transactions, outbox/recovery, cross-process locks and duplicate-confirm protection would need a later architectural decision. Goal-version checks detect ordinary edits after preview but are not a transactional lock against concurrent external writers.
