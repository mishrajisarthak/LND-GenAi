import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";

export class FixtureModel {
  calls = [];
  fail = false;
  empty = false;
  delay = 0;
  async invoke(messages) {
    this.calls.push(structuredClone(messages));
    if (this.delay)
      await new Promise((resolve) => setTimeout(resolve, this.delay));
    if (this.fail) throw new Error("Synthetic provider failure");
    if (this.empty) return { content: "   " };
    const system = messages[0][1];
    let content;
    if (system.includes("study planner"))
      content =
        "Day 1: Hooks practice (1.5h)\nDay 2: Routing (1.5h)\nDay 3: Redux (1.5h)\nDay 4: Integration practice (1.5h)\nDay 5: Revision (1.5h)";
    else if (system.includes("interview coach")) {
      const d = JSON.parse(messages[1][1]);
      content = Array.from(
        { length: d.questionCount },
        (_, i) =>
          `${i + 1}. ${d.profile.experienceLevel} ${d.profile.role}: explain ${d.profile.topics[i % d.profile.topics.length]}.`,
      ).join("\n");
    } else if (system.includes("evaluate one"))
      content =
        "Correctness: inspect lexical scope. Missing concepts: retained outer bindings. Improvement: show a closure counter example. This fixture cannot assess semantic correctness.";
    else if (system.includes("project review"))
      content =
        "Functionality: supplied summary is limited evidence. Validation: inspect supplied code. Error handling: no execution evidence. Code organization: provide module boundaries. No tests were run. Instructor approval required.";
    else {
      const combined = messages
        .slice(1)
        .map((m) => m[1])
        .join(" ");
      const language = /Python/i.test(combined)
        ? "Python"
        : /JavaScript/i.test(combined)
          ? "JavaScript"
          : "unknown";
      content = `Synthetic tutor fixture: preferred language ${language}. Previous example: closure counter.`;
    }
    return { content };
  }
}
export async function database() {
  mongoose.set("bufferCommands", false);
  const mongo = await MongoMemoryServer.create({
    instance: { dbName: "synthetic_assignments" },
  });
  await mongoose.connect(mongo.getUri(), { serverSelectionTimeoutMS: 2000 });
  return mongo;
}
export async function serve(app) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    server,
    url: `http://127.0.0.1:${server.address().port}`,
    close: () =>
      new Promise((resolve, reject) =>
        server.close((e) => (e ? reject(e) : resolve())),
      ),
  };
}
export function requester(url, records = []) {
  return async (method, path, body, headers = {}) => {
    const response = await fetch(url + path, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = response.status === 204 ? null : await response.json();
    records.push({
      method,
      path,
      request: body,
      status: response.status,
      response: data,
    });
    return { status: response.status, body: data };
  };
}
export async function evidence(file, records, model, extras = {}) {
  const folder = new URL("../evidence/", import.meta.url);
  await mkdir(folder, { recursive: true });
  await writeFile(
    new URL(file, folder),
    JSON.stringify(
      {
        synthetic: true,
        provider: "deterministic fixture; no live Gemini calls",
        database: "real temporary MongoDB process",
        requests: records,
        modelInputs: model.calls,
        ...extras,
      },
      null,
      2,
    ),
  );
}
