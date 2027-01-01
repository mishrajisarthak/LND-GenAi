# Decisions — 2027-01-01

- Compare the instructor's `assignments` index to the student's repository: all six Week 1 folders exist, Week 2/3 absent. Scope is the six missing assignments; do not rewrite Week 1.
- Use the course stack: plain JavaScript, React, Express, Mongoose/MongoDB and ChatGoogleGenerativeAI from LangChain. Use two labeled weekly applications with assignment modules and shared infrastructure.
- Use local-only servers and synthetic data. No public deployment or authorization model is introduced. Same-origin validation and safe text rendering are baseline controls, not authentication.
- Follow the course's default Gemini model through a configurable environment variable. No credentials are present; tests inject explicit fixtures without adding a runtime mock mode.
- Upgrade new MongoDB dependencies to Mongoose 9.14.2+ and mongodb-memory-server 12.1.0+ after npm audit identified critical advisories in the initially installed older dependencies. The resulting audit reported zero vulnerabilities. Week 1 dependencies are unchanged.
- Preserve Array/Map exercises and use a separate Mongo mode. This keeps earlier stages independently testable while allowing the UI to demonstrate persistent retrieval.
- Keep standalone MongoDB support and document partial-write/concurrency limits rather than claiming multi-document atomicity. Live semantic model review remains separate from deterministic testing.
