// Runs the vendored upstream file check against this repo, served from a loopback server.
// The only socket is on 127.0.0.1. The page check needs Chrome and is not run here.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Inspector } from "../sentinel/inspect.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const run = promisify(execFile);
let server;
let base;

before(async () => {
  server = spawn(process.execPath, ["skills/agentify-website/scripts/serve_site.mjs", ".", "--host", "127.0.0.1", "--port", "0"], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "inherit"],
  });
  base = await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.stdout.on("data", (chunk) => {
      const match = /Open (\S+)/.exec(String(chunk));
      if (match) {
        resolve(match[1]);
      }
    });
  });
});

after(() => server?.kill());

test("conformance file check has no failing criterion", async () => {
  let output;
  try {
    ({ stdout: output } = await run(process.execPath, ["conformance/check_site.mjs", base, "--files-only"], { cwd: ROOT }));
  } catch (error) {
    output = error.stdout;
  }
  const failing = output.split("\n").filter((line) => /^FAIL\s/.test(line));
  assert.deepEqual(failing, []);
  assert.match(output, /PASS\s+N6 network.front_agent/);
});

test("the live server sends CORS headers on the public files and serves the sample page", async () => {
  for (const file of ["agent-manifest.json", "site_sentinel.network.json", "agent-mcp.json"]) {
    const response = await fetch(new URL(file, base));
    assert.equal(response.status, 200, file);
    assert.equal(response.headers.get("access-control-allow-origin"), "*", file);
  }
  assert.equal((await fetch(new URL("sample_site/index.html", base))).status, 200);
  assert.equal((await fetch(new URL("bridge/action-bridge.html", base))).status, 200);
});

test("the checker inspects this repo end to end through real HTTP on loopback", async () => {
  const outcome = await Inspector.inspect(base, { environment: "headless" });
  assert.equal(outcome.ok, true);
  assert.equal(outcome.report.readiness.verdict, "pass", JSON.stringify(outcome.report.readiness.checks));
  assert.equal(outcome.report.security.risk, "low", JSON.stringify(outcome.report.security.findings));
});
