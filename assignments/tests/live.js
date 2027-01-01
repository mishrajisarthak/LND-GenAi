// Opt-in integration smoke run. Uses fresh synthetic collections; never drops a database.
import { config } from "dotenv";
import mongoose from "mongoose";
import { createModel } from "../shared/llm.js";
import { createApp as week2 } from "../week-2/app.js";
import { createApp as week3 } from "../week-3/app.js";
import { serve, requester } from "./support.js";
import { mkdir, writeFile } from "node:fs/promises";
config({ path: new URL("../week-2/.env", import.meta.url), quiet: true });
if (!process.env.GEMINI_API_KEY || !process.env.MONGODB_URI) {
  console.error(
    "Live tests blocked: set GEMINI_API_KEY and MONGODB_URI in week-2/.env or environment. No model call made.",
  );
  process.exitCode = 1;
} else {
  let h2, h3;
  const records = [];
  const dbName = `lnd_synthetic_live_${Date.now()}`;
  try {
    const model = createModel();
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName,
      serverSelectionTimeoutMS: 5000,
    });
    h2 = await serve(week2({ model }));
    h3 = await serve(week3({ model, mode: "mongo" }));
    const r2 = requester(h2.url, records),
      r3 = requester(h3.url, records);
    async function expect(promise, status) {
      const r = await promise;
      if (r.status !== status)
        throw new Error(`Expected ${status}, received ${r.status}`);
      return r.body;
    }
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 4);
    const goal = await expect(
      r2("POST", "/api/goals", {
        subject: "React",
        topics: ["Hooks", "Routing", "Redux"],
        deadline: date.toISOString().slice(0, 10),
        hoursPerDay: 1.5,
        proficiency: "Beginner",
      }),
      201,
    );
    const preview = await expect(
      r2("POST", "/api/plans/preview", { goalId: goal._id }),
      200,
    );
    await expect(r2("POST", "/api/plans/confirm", preview), 201);
    const profile = await expect(
      r2("POST", "/api/profiles", {
        role: "Frontend Developer",
        experienceLevel: "Intermediate",
        topics: ["JavaScript", "React"],
      }),
      201,
    );
    await expect(
      r2("POST", "/api/practice/generate", {
        profileId: profile._id,
        questionCount: 5,
      }),
      201,
    );
    await expect(
      r2("POST", "/api/practice/review", {
        profileId: profile._id,
        question: "Explain closures",
        answer: "A function retains access to its lexical environment.",
      }),
      201,
    );
    const rubric = await expect(
      r2("POST", "/api/rubrics", {
        title: "Synthetic validation rubric",
        assignmentInstructions: "Validate input.",
        criteria: [
          {
            name: "Validation",
            description: "Look for explicit type and required-field checks.",
          },
        ],
      }),
      201,
    );
    const s = await expect(
      r2("POST", "/api/submissions", {
        rubricId: rubric._id,
        projectName: "Synthetic API",
        summary: "Checks the input.",
        codeExcerpt:
          'if (typeof name !== "string") return res.sendStatus(400);',
      }),
      201,
    );
    await expect(r2("POST", `/api/submissions/${s._id}/reviews`, {}), 201);
    // No automatic human approval in live runs.
    await expect(
      r3("POST", "/api/tutor/chat", {
        conversationId: "synthetic-live-A",
        prompt: "My preferred language is JavaScript.",
      }),
      200,
    );
    await expect(
      r3("POST", "/api/tutor/chat", {
        conversationId: "synthetic-live-A",
        prompt: "Which language do I prefer?",
      }),
      200,
    );
    await expect(
      r3("GET", "/api/conversations/synthetic-live-A/messages"),
      200,
    );
    const folder = new URL("../evidence/", import.meta.url);
    await mkdir(folder, { recursive: true });
    await writeFile(
      new URL("live-http.json", folder),
      JSON.stringify(
        {
          synthetic: true,
          provider: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
          dbName,
          requests: records,
        },
        null,
        2,
      ),
    );
    console.log(
      "Live integration smoke passed. Manually assess model accuracy and time allocations before final submission.",
    );
  } finally {
    await h2?.close();
    await h3?.close();
    await mongoose.disconnect();
  }
}
