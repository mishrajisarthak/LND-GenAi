import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { fork } from "node:child_process";
import { once } from "node:events";
import { createApp } from "../week-3/app.js";
import {
  MapMemory,
  StatelessMemory,
  ArrayMemory,
} from "../week-3/01-memory-tutor/memory.js";
import { tutorService } from "../week-3/01-memory-tutor/service.js";
import {
  Conversation,
  Message,
} from "../week-3/03-persistent-memory/models.js";
import {
  FixtureModel,
  database,
  serve,
  requester,
  evidence,
} from "./support.js";
let mongo, mapHttp, dbHttp, mapReq, dbReq;
const model = new FixtureModel();
const map = new MapMemory();
const records = [];
const stages = [];
before(async () => {
  mongo = await database();
  mapHttp = await serve(createApp({ model, memory: map }));
  dbHttp = await serve(createApp({ model, mode: "mongo" }));
  mapReq = requester(mapHttp.url, records);
  dbReq = requester(dbHttp.url, records);
});
after(async () => {
  try {
    await evidence("week3-http.json", records, model, {
      stages,
      databaseRecords: {
        conversations: await Conversation.find().lean(),
        messages: await Message.find()
          .sort({ conversationId: 1, createdAt: 1, _id: 1 })
          .lean(),
      },
    });
  } finally {
    await mapHttp?.close();
    await dbHttp?.close();
    await mongoose.disconnect();
    await mongo?.stop();
  }
});
test("W3.01 stateless, shared array risk and isolated Map traces", async () => {
  for (const [stage, Memory, expected] of [
    ["stateless", StatelessMemory, 2],
    ["shared-array", ArrayMemory, 4],
    ["isolated-map", MapMemory, 2],
  ]) {
    const fixture = new FixtureModel();
    const service = tutorService(new Memory(), fixture);
    await service.chat({
      conversationId: "A",
      prompt: "My preferred language is JavaScript.",
    });
    await service.chat({
      conversationId: "B",
      prompt: "Which language do I prefer?",
    });
    assert.equal(fixture.calls[1].length, expected);
    stages.push({ stage, modelInputs: fixture.calls });
  }
});
test("W3.01 two IDs retain separate preferences and both sides of earlier turns", async () => {
  for (const [conversationId, prompt] of [
    ["A", "My preferred language is JavaScript."],
    ["B", "My preferred language is Python."],
    ["A", "What language do I prefer?"],
    ["B", "What language do I prefer?"],
  ])
    assert.equal(
      (await mapReq("POST", "/api/tutor/chat", { conversationId, prompt }))
        .status,
      200,
    );
  assert.match(
    model.calls
      .at(-2)
      .map((m) => m[1])
      .join(" "),
    /JavaScript/,
  );
  assert.doesNotMatch(
    model.calls
      .at(-2)
      .map((m) => m[1])
      .join(" "),
    /Python/,
  );
  assert.equal(model.calls.at(-1).length, 4);
  assert.equal(model.calls.at(-1)[2][0], "ai");
  assert.equal(
    model.calls.at(-1).filter((m) => m[1] === "What language do I prefer?")
      .length,
    1,
  );
});
test("W3.01 simplify follow-up includes previous assistant example", async () => {
  await mapReq("POST", "/api/tutor/chat", {
    conversationId: "A",
    prompt: "Simplify the previous example.",
  });
  assert.ok(
    model.calls
      .at(-1)
      .some((m) => m[0] === "ai" && m[1].includes("closure counter")),
  );
});
test("W3.01 clearing A preserves B, reused A is empty", async () => {
  const b = await map.history("B");
  assert.equal(
    (await mapReq("DELETE", "/api/tutor/conversations/A")).status,
    204,
  );
  assert.deepEqual(await map.history("B"), b);
  await mapReq("POST", "/api/tutor/chat", {
    conversationId: "A",
    prompt: "New start",
  });
  assert.equal(model.calls.at(-1).length, 2);
});
test("W3.01 new RAM instance loses all memory", async () => {
  const reopened = await serve(createApp({ model }));
  try {
    await requester(reopened.url, records)("POST", "/api/tutor/chat", {
      conversationId: "B",
      prompt: "Which language?",
    });
    assert.equal(model.calls.at(-1).length, 2);
  } finally {
    await reopened.close();
  }
});
test("W3.01 invalid ID/prompt and provider failures preserve history", async () => {
  for (const body of [
    { prompt: "x" },
    { conversationId: "bad id", prompt: "x" },
    { conversationId: "x", prompt: "" },
    { conversationId: "x", prompt: "x".repeat(10001) },
  ])
    assert.equal((await mapReq("POST", "/api/tutor/chat", body)).status, 400);
  const previous = await map.history("B");
  for (const kind of ["fail", "empty"]) {
    model[kind] = true;
    try {
      assert.equal(
        (
          await mapReq("POST", "/api/tutor/chat", {
            conversationId: "B",
            prompt: "Failed request",
          })
        ).status,
        502,
      );
    } finally {
      model[kind] = false;
    }
  }
  assert.deepEqual(await map.history("B"), previous);
});
test("W3.01 concurrent same-ID turns/clear return 409, different IDs proceed", async () => {
  model.delay = 100;
  const pending = mapReq("POST", "/api/tutor/chat", {
    conversationId: "busy",
    prompt: "first",
  });
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(
    (
      await mapReq("POST", "/api/tutor/chat", {
        conversationId: "busy",
        prompt: "second",
      })
    ).status,
    409,
  );
  assert.equal(
    (await mapReq("DELETE", "/api/tutor/conversations/busy")).status,
    409,
  );
  assert.equal(
    (
      await mapReq("POST", "/api/tutor/chat", {
        conversationId: "other",
        prompt: "independent",
      })
    ).status,
    200,
  );
  assert.equal((await pending).status, 200);
  model.delay = 0;
});
test("W3.03 first and second turns create 1 metadata and 4 ordered message documents", async () => {
  for (const prompt of [
    "My preferred language is JavaScript.",
    "Simplify the example.",
  ])
    assert.equal(
      (
        await dbReq("POST", "/api/tutor/chat", {
          conversationId: "persistent-A",
          prompt,
        })
      ).status,
      200,
    );
  assert.equal(await Conversation.countDocuments({ _id: "persistent-A" }), 1);
  assert.equal(
    await Message.countDocuments({ conversationId: "persistent-A" }),
    4,
  );
  const metadata = await Conversation.findById("persistent-A");
  assert.equal(metadata.title, "My preferred language is JavaScript.");
  assert.equal(model.calls.at(-1).length, 4);
  assert.equal(model.calls.at(-1)[1][0], "human");
  assert.equal(model.calls.at(-1)[2][0], "ai");
});
test("W3.03 different ID isolation and list most recent activity first", async () => {
  await new Promise((r) => setTimeout(r, 5));
  await dbReq("POST", "/api/tutor/chat", {
    conversationId: "persistent-B",
    prompt: "My preferred language is Python.",
  });
  assert.equal(model.calls.at(-1).length, 2);
  const r = await dbReq("GET", "/api/conversations");
  assert.equal(r.status, 200);
  assert.equal(r.body[0].id, "persistent-B");
  assert.equal(r.body[0].title, "My preferred language is Python.");
});
test("W3.03 ordered history excludes database fields; unknown ID is 404", async () => {
  const r = await dbReq("GET", "/api/conversations/persistent-A/messages");
  assert.equal(r.status, 200);
  assert.deepEqual(
    r.body.messages.map((m) => m.role),
    ["user", "assistant", "user", "assistant"],
  );
  assert.deepEqual(Object.keys(r.body.messages[0]).sort(), ["content", "role"]);
  assert.equal(
    (await dbReq("GET", "/api/conversations/missing/messages")).status,
    404,
  );
  assert.equal(
    (await dbReq("GET", "/api/conversations/bad.id/messages")).status,
    400,
  );
});
test("W3.03 real Node server process restart retains MongoDB history", async () => {
  async function start() {
    const child = fork(new URL("./restart-child.js", import.meta.url), {
      env: { ...process.env, TEST_MONGODB_URI: mongo.getUri() },
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    });
    const [message] = await once(child, "message");
    return { child, req: requester(message.url, records) };
  }
  async function stop(p) {
    p.child.send("stop");
    await once(p.child, "exit");
  }
  let p = await start();
  try {
    assert.equal(
      (
        await p.req("POST", "/api/tutor/chat", {
          conversationId: "restart",
          prompt: "My preferred language is Python.",
        })
      ).status,
      200,
    );
  } finally {
    await stop(p);
  }
  p = await start();
  try {
    const r = await p.req("POST", "/api/tutor/chat", {
      conversationId: "restart",
      prompt: "Which language do I prefer?",
    });
    assert.equal(r.status, 200);
    assert.match(r.body.response, /Python/);
    assert.equal(
      (await p.req("GET", "/api/conversations/restart/messages")).body.messages
        .length,
      4,
    );
  } finally {
    await stop(p);
  }
});
test("W3.03 provider failures leave database unchanged", async () => {
  const count = await Message.countDocuments();
  model.fail = true;
  try {
    assert.equal(
      (
        await dbReq("POST", "/api/tutor/chat", {
          conversationId: "persistent-A",
          prompt: "bad provider",
        })
      ).status,
      502,
    );
    assert.equal(
      (
        await dbReq("POST", "/api/tutor/chat", {
          conversationId: "failed-new",
          prompt: "bad provider",
        })
      ).status,
      502,
    );
  } finally {
    model.fail = false;
  }
  assert.equal(await Message.countDocuments(), count);
  assert.equal(await Conversation.countDocuments({ _id: "failed-new" }), 0);
});
test("W3.03 equal timestamps use ObjectID tie-breaker and index exists", async () => {
  const d = new Date("2027-01-01T00:00:00Z");
  await Message.updateMany(
    { conversationId: "persistent-A" },
    { $set: { createdAt: d } },
    { timestamps: false },
  );
  const r = await dbReq("GET", "/api/conversations/persistent-A/messages");
  assert.deepEqual(
    r.body.messages.map((m) => m.role),
    ["user", "assistant", "user", "assistant"],
  );
  await Message.init();
  const indexes = await Message.collection.indexes();
  assert.ok(
    indexes.some(
      (i) =>
        JSON.stringify(i.key) ===
        JSON.stringify({ conversationId: 1, createdAt: 1, _id: 1 }),
    ),
  );
});
test("W3.03 database unavailable returns 500 without false success", async () => {
  await mongoose.disconnect();
  try {
    assert.equal(
      (
        await dbReq("POST", "/api/tutor/chat", {
          conversationId: "persistent-A",
          prompt: "database offline",
        })
      ).status,
      500,
    );
    assert.equal((await dbReq("GET", "/api/conversations")).status, 500);
  } finally {
    await mongoose.connect(mongo.getUri());
  }
});
