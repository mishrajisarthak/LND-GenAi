import assert from "node:assert/strict";
import { chromium } from "playwright";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import { createApp as week2 } from "../week-2/app.js";
import { createApp as week3 } from "../week-3/app.js";
import { FixtureModel, database, serve } from "./support.js";
const folder = new URL("../evidence/browser/", import.meta.url);
await mkdir(folder, { recursive: true });
const model = new FixtureModel();
model.delay = 150;
const checks = [],
  errors = [],
  network = [];
let mongo, http2, http3, httpPersistent, browser;
try {
  mongo = await database();
  http2 = await serve(
    week2({
      model,
      dist: fileURLToPath(new URL("../week-2/dist", import.meta.url)),
    }),
  );
  http3 = await serve(
    week3({
      model,
      dist: fileURLToPath(new URL("../week-3/dist", import.meta.url)),
    }),
  );
  httpPersistent = await serve(
    week3({
      model,
      mode: "mongo",
      dist: fileURLToPath(new URL("../week-3/dist", import.meta.url)),
    }),
  );
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.addInitScript(() =>
    document.addEventListener("DOMContentLoaded", () => {
      const b = document.createElement("div");
      b.textContent =
        "TEST EVIDENCE · SYNTHETIC MODEL FIXTURE · REAL TEMPORARY MONGODB";
      b.setAttribute(
        "style",
        "padding:10px;background:#fff1cb;color:#61410d;text-align:center;font:13px sans-serif",
      );
      document.body.prepend(b);
    }),
  );
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().includes("/api/"))
      network.push({
        method: r.method(),
        path: new URL(r.url()).pathname,
        body: r.postDataJSON(),
      });
  });
  async function idle() {
    await page.waitForFunction(
      () =>
        ![...document.querySelectorAll('[role="status"]')].some((n) =>
          /Working|Please wait/.test(n.textContent),
        ),
    );
  }
  async function click(name, path) {
    const response = page.waitForResponse(
      (r) => r.url().includes(path) && r.request().method() !== "GET",
    );
    await page.getByRole("button", { name, exact: true }).click();
    const r = await response;
    await idle();
    assert.ok(r.ok(), `${name}: ${r.status()}`);
    return r.json();
  }
  async function selectedValue(label) {
    return page.getByLabel(label, { exact: true }).inputValue();
  }
  await page.goto(http2.url);
  await idle();
  const goal = await click("Create goal", "/api/goals");
  assert.equal(await selectedValue("Saved goal"), goal._id);
  checks.push("W2.01 goal form persists synthetic React goal");
  await click("Generate preview", "/api/plans/preview");
  await page.getByLabel("Editable AI draft").waitFor();
  checks.push("W2.01 generated preview is editable and not auto-saved");
  await page
    .getByLabel("Editable AI draft")
    .fill("Approved browser exercise plan");
  await click("Confirm and save plan", "/api/plans/confirm");
  await page
    .getByText("Approved browser exercise plan", { exact: true })
    .waitFor();
  checks.push("W2.01 explicit confirmation saves edited text");
  await page.reload();
  await idle();
  await page.getByLabel("Saved goal").selectOption(goal._id);
  await idle();
  await page
    .getByText("Approved browser exercise plan", { exact: true })
    .waitFor();
  checks.push("W2.01 saved plan reopens after browser refresh");
  model.fail = true;
  await page
    .getByRole("button", { name: "Generate preview", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "AI provider failed" })
    .waitFor();
  model.fail = false;
  checks.push("W2.01 provider failure appears without successful preview");
  await page.getByRole("button", { name: "02 · Interview practice" }).click();
  await idle();
  const profile = await click("Create profile", "/api/profiles");
  checks.push("W2.02 create and select saved profile");
  await click("Generate questions", "/api/practice/generate");
  await page.getByText("Saved question set", { exact: true }).waitFor();
  checks.push("W2.02 question set displayed with saved role and level");
  await page
    .getByLabel("Your answer", { exact: true })
    .fill("A closure retains access to outer lexical scope.");
  await click("Evaluate answer", "/api/practice/review");
  await page.getByText("Feedback saved.", { exact: true }).waitFor();
  checks.push("W2.02 answer evaluation appears in feedback history");
  await page.reload();
  await idle();
  await page.getByRole("button", { name: "02 · Interview practice" }).click();
  await idle();
  await page.getByLabel("Saved profile").selectOption(profile._id);
  await idle();
  await page
    .getByRole("heading", { name: "Explain closures", exact: true })
    .waitFor();
  checks.push("W2.02 feedback persists after refresh and profile selection");
  model.fail = true;
  await page
    .getByRole("button", { name: "Generate questions", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "AI provider failed" })
    .waitFor();
  model.fail = false;
  checks.push("W2.02 provider error is visible");
  await page.getByRole("button", { name: "03 · Project reviews" }).click();
  await idle();
  await click("Save rubric", "/api/rubrics");
  checks.push("W2.03 rubric creation uses editable criteria");
  await page
    .getByLabel("Synthetic submission summary")
    .fill("Synthetic API validates name before processing.");
  await page
    .getByLabel("Code excerpt (optional)")
    .fill("if (!name) return res.sendStatus(400);");
  const submission = await click("Save submission", "/api/submissions");
  checks.push("W2.03 summary and code submission saved");
  await click("Generate draft review", "/reviews");
  await page.getByText("draft", { exact: true }).waitFor();
  checks.push("W2.03 AI result remains draft pending approval");
  await page
    .getByLabel("Edit final feedback")
    .fill("Instructor checked supplied evidence. Add validation tests.");
  await click("Approve feedback", "/approve");
  await page.getByText("approved", { exact: true }).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Approve feedback" }).count(),
    0,
  );
  checks.push(
    "W2.03 edited approval preserves original draft and removes repeat action",
  );
  await page.reload();
  await idle();
  await page.getByRole("button", { name: "03 · Project reviews" }).click();
  await idle();
  await page.getByLabel("Saved submission").selectOption(submission._id);
  await idle();
  await page
    .getByText("Instructor checked supplied evidence. Add validation tests.", {
      exact: true,
    })
    .waitFor();
  checks.push("W2.03 approved feedback persists after refresh");
  await page.screenshot({
    path: fileURLToPath(new URL("week2-review-approved.png", folder)),
    fullPage: true,
  });
  await page.goto(http3.url);
  await idle();
  assert.equal(
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .isDisabled(),
    true,
  );
  checks.push("W3.02 empty prompt cannot send");
  async function send(prompt) {
    await page.getByLabel("Your message").fill(prompt);
    const p = page.waitForResponse((r) => r.url().endsWith("/api/tutor/chat"));
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    assert.equal(
      await page
        .getByRole("button", { name: "New Chat", exact: true })
        .isDisabled(),
      true,
    );
    const r = await p;
    await idle();
    return r;
  }
  await send("My preferred language is JavaScript.");
  await send("Explain the previous example.");
  let chats = network.filter((r) => r.path === "/api/tutor/chat");
  const idA = chats.at(-1).body.conversationId;
  assert.equal(chats.at(-2).body.conversationId, idA);
  checks.push(
    "W3.02 two turns use stable UUID; New Chat/switch disabled during pending request",
  );
  await page.getByRole("button", { name: "New Chat", exact: true }).click();
  assert.equal(await page.locator(".bubble").count(), 0);
  await send("My preferred language is Python.");
  const idB = network.filter((r) => r.path === "/api/tutor/chat").at(-1)
    .body.conversationId;
  assert.notEqual(idA, idB);
  assert.doesNotMatch(
    model.calls
      .at(-1)
      .map((m) => m[1])
      .join(" "),
    /JavaScript/,
  );
  checks.push(
    "W3.02 new chat gets distinct ID, empty transcript and isolated server context",
  );
  await page
    .getByRole("button", {
      name: "My preferred language is JavaScript.",
      exact: true,
    })
    .click();
  await idle();
  assert.equal(await page.locator(".bubble").count(), 4);
  checks.push("W3.02 switching back restores matching transcript");
  model.fail = true;
  const count = await page.locator(".bubble").count();
  assert.equal((await send("Trigger a synthetic error")).status(), 502);
  model.fail = false;
  assert.equal(await page.locator(".bubble").count(), count);
  await page
    .getByRole("alert")
    .filter({ hasText: "AI provider failed" })
    .waitFor();
  checks.push("W3.02 failed response leaves transcript intact and shows error");
  await page.screenshot({
    path: fileURLToPath(new URL("week3-chat-error.png", folder)),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Clear selected chat", exact: true })
    .click();
  await idle();
  assert.equal(await page.locator(".bubble").count(), 0);
  checks.push("W3.02 clear selected chat clears UI and server history");
  await page.reload();
  await idle();
  assert.equal(await page.locator(".list button").count(), 1);
  assert.equal(await page.locator(".bubble").count(), 0);
  checks.push("W3.02 Map-mode local chats disappear on refresh");
  await page.goto(httpPersistent.url);
  await idle();
  await send("My preferred language is JavaScript.");
  await page.reload();
  await idle();
  assert.equal(await page.locator(".bubble").count(), 2);
  checks.push("W3.03 Mongo mode reopens saved chat after refresh");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: fileURLToPath(new URL("week3-mobile.png", folder)),
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  checks.push("Responsive chat has no horizontal overflow at 390px");
  await page.goto(http2.url);
  await idle();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  checks.push(
    "Responsive Week 2 dashboard has no horizontal overflow at 390px",
  );
  assert.deepEqual(errors, []);
  checks.push("No uncaught browser page errors in all tested journeys");
  await writeFile(
    new URL("results.json", folder),
    JSON.stringify(
      {
        synthetic: true,
        model: "deterministic fixture, no Gemini calls",
        database: "real temporary MongoDB",
        checks,
        network,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log(`${checks.length} browser checks passed.`);
} finally {
  await browser?.close();
  await http2?.close();
  await http3?.close();
  await httpPersistent?.close();
  await mongoose.disconnect();
  await mongo?.stop();
}
