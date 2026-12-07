import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { createApp } from '../src/app.js';
import { createLiveServices } from '../src/services.js';
import { groups } from './cases.js';
import { evidencePage } from './evidence-page.js';
import { installProviderFixtures } from './provider-fixtures.js';

const live = process.argv.includes('--live');
const capture = !process.argv.includes('--no-evidence');
const retryFailed = process.argv.includes('--retry-failed');
const rerunAssignment = process.argv.find((argument) => argument.startsWith('--rerun='))?.slice('--rerun='.length);
const mode = live ? 'Live Gemini and Tavily' : 'Simulated provider responses · actual HTTP requests and tool execution';
const evidenceDir = join('evidence', live ? 'live' : 'simulated');
const transcript = join(evidenceDir, 'requests-and-responses.json');
const toolLog = join(evidenceDir, 'tool-executions.log');
const fixtures = live ? null : installProviderFixtures();
const consoleLog = console.log;
const originalFetch = globalThis.fetch;
const logs = [];
let server;
let failures = 0;

try {
  if (live && !process.env.TAVILY_API_KEY?.trim()) throw new Error('Set TAVILY_API_KEY for the full live acceptance suite.');
  if (rerunAssignment && (!retryFailed || !groups.some(({ id }) => id === rerunAssignment))) {
    throw new Error('--rerun requires --retry-failed and a valid assignment entry name.');
  }
  const prior = new Map();
  if (retryFailed) {
    if (!live || !capture) throw new Error('--retry-failed requires live mode and evidence capture.');
    const previous = JSON.parse(await readFile(transcript, 'utf8'));
    for (const group of previous.report) prior.set(group.id, group.results);
    const previousLogs = await readFile(toolLog, 'utf8');
    logs.push(...previousLogs.split(/\r?\n/).slice(2).filter(Boolean), 'Retry of incomplete live tests');
  }
  if (live) {
    const interval = Number(process.env.ACCEPTANCE_GEMINI_INTERVAL_MS ?? 4300);
    if (!Number.isFinite(interval) || interval < 0 || interval > 60000) {
      throw new Error('ACCEPTANCE_GEMINI_INTERVAL_MS must be between 0 and 60000.');
    }
    let nextGeminiRequest = 0;
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.hostname !== 'generativelanguage.googleapis.com') return originalFetch(input, init);
      const now = Date.now();
      const start = Math.max(now, nextGeminiRequest);
      nextGeminiRequest = start + interval;
      if (start > now) await delay(start - now);
      const response = await originalFetch(input, init);
      if (!response.ok) console.error(`[Gemini HTTP] ${response.status}`);
      return response;
    };
  }
  server = createApp(createLiveServices()).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const report = [];

  console.log = (...args) => {
    if (typeof args[0] === 'string' && args[0].startsWith('[tool]')) logs.push(args[0]);
    consoleLog(...args);
  };

  for (const { id, title, route, cases } of groups) {
    const results = [];
    for (const scenario of cases) {
      if (live && scenario.fixtureOnly) continue;
      const requestBody = scenario.body ?? { prompt: scenario.prompt };
      const passedEarlier = id !== rerunAssignment && prior.get(id)?.find((row) => row.passed
        && row.name === scenario.name && isDeepStrictEqual(row.requestBody, requestBody));
      if (passedEarlier) {
        results.push(passedEarlier);
        continue;
      }
      fixtures?.begin(scenario);
      const logStart = logs.length;
      const response = await fetch(`${base}${route}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(requestBody),
      });
      const status = response.status;
      const responseBody = await response.json();
      let passed = true;
      try {
        fixtures?.verify();
        assert.equal(status, scenario.status ?? 200);
        if (status === 200) {
          assert.deepEqual(Object.keys(responseBody), ['response']);
          assert.ok(typeof responseBody.response === 'string' && responseBody.response.trim());
          for (const pattern of scenario.check ?? []) assert.match(responseBody.response, pattern);
        } else {
          assert.deepEqual(Object.keys(responseBody), ['error']);
        }
        if (id === '06-shopping-advisor' && !scenario.tools?.some(({ name }) => name === 'tavily_search')) {
          assert.ok(!logs.slice(logStart).some((line) => line.includes(' tavily_search ')), 'Unexpected external search');
        }
      } catch (error) {
        passed = false;
        failures += 1;
        console.error(`FAIL ${id} / ${scenario.name}\n${error.message}`);
      }
      results.push({ name: scenario.name, requestBody, status, responseBody, passed });
    }
    consoleLog(`${id}: ${results.filter(({ passed }) => passed).length}/${results.length} passed`);
    report.push({ id, title, route, results });
  }

  if (capture) {
    await mkdir(evidenceDir, { recursive: true });
    await writeFile(transcript, `${JSON.stringify({ mode, report }, null, 2)}\n`);
    await writeFile(toolLog, `${mode}\n\n${logs.join('\n')}\n`);
    await Promise.all(report.map((group) => writeFile(join(evidenceDir, `${group.id}.html`), evidencePage(group, mode))));
    consoleLog(`Evidence saved in ${evidenceDir}`);
  }
  consoleLog(`${report.reduce((total, group) => total + group.results.length, 0)} HTTP requests tested in total`);
} catch (error) {
  failures += 1;
  console.error(error.message);
} finally {
  console.log = consoleLog;
  fixtures?.restore();
  if (live) globalThis.fetch = originalFetch;
  if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

process.exitCode = failures ? 1 : 0;
