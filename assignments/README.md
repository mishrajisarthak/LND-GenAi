# Week 1 Assignment Submission

Each of the six numbered folders is a standalone Node.js project with its own source, package.json, lockfile, .gitignore, .env.example, README and tested response evidence.

Open an assignment folder and follow its README. Each project supports `npm ci`, `npm start`, `npm test`, and `npm run test:live`. Configure keys locally using the provided environment template.

All 43 live HTTP requests passed in the original combined project. After restructuring, all 45 simulated HTTP requests passed through the six standalone projects. Live response transcripts and screenshots are included per assignment. Agent assignments include actual tool execution logs.

## Weeks 2 and 3

The Week 1 projects above are preserved. The following six assignments are added as clearly labeled modules in two local applications:

| Week | Assignment | Location |
| --- | --- | --- |
| 2 | Personalized AI Study Plan Generator | [01-study-plan](week-2/01-study-plan/README.md) |
| 2 | AI Interview Preparation Workspace | [02-interview-workspace](week-2/02-interview-workspace/README.md) |
| 2 | AI Project Submission Review Dashboard | [03-project-reviewer](week-2/03-project-reviewer/README.md) |
| 3 | Memory-Enabled Coding Tutor | [01-memory-tutor](week-3/01-memory-tutor/README.md) |
| 3 | Multi-Conversation AI Chat UI | [02-multi-chat](week-3/02-multi-chat/README.md) |
| 3 | Persistent AI Conversation History | [03-persistent-memory](week-3/03-persistent-memory/README.md) |

From this `assignments` directory, run `npm ci` and `npm run build`. Configure each week's `.env` from its `.env.example`, then run `npm run start:week2` or `npm run start:week3`. See each week's README for MongoDB setup and memory modes. Node 22.20+ is recommended.

Weeks 2/3 evidence is explicitly synthetic: deterministic model fixtures and a real temporary MongoDB process. It does not establish live Gemini response quality. See [TESTING.md](TESTING.md) and [evidence](evidence/) for verification and remaining live checks.
