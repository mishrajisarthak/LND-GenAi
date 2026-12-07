# Career Research Assistant

This standalone project implements `POST /career/analyze`. It uses JavaScript, Express and the assignment's required AI integration.

## Setup and run

Open this assignment folder in PowerShell. Install Node.js 22 or later, then run the commands below.

```powershell
npm ci
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env`. Set `TAVILY_API_KEY` for external search. Use standard `NAME=value` entries. Start this assignment with `npm start`. The default URL is `http://127.0.0.1:3000`. Set a different `PORT` in `.env` to run several assignments simultaneously.

## Endpoint and requests

Send JSON to `POST /career/analyze`. The [tested request transcript](evidence/live/requests-and-responses.json) contains the request fields and live responses for this assignment. A successful response has one `response` string. Validation failures return HTTP 400, and AI failures return HTTP 502.

## Verification

```powershell
npm test
npm run test:live
```

`npm test` runs this assignment's acceptance tests with scripted provider responses and real HTTP handling. `npm run test:live` uses the configured API keys and saves fresh evidence. Live tests may use provider quota.

The `evidence/live/` folder includes at least five tested requests and a response screenshot from live Gemini testing. It also contains logs of actual agent tool executions. The simulated evidence includes validation and failure checks. The submitted live evidence was captured before the projects were separated. Each standalone project was checked again using its simulated acceptance suite after restructuring.
