// Serves both sites on loopback and runs the upstream checks on the demo and on its partner.
// The only sockets are on 127.0.0.1. The page check needs Chrome and is not run here.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const run = promisify(execFile);
const servers = [];
let sentinel;
let demo;

async function serve(folder) {
  const child = spawn(process.execPath, ["skills/agentify-website/scripts/serve_site.mjs", folder, "--host", "127.0.0.1", "--port", "0"], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "inherit"],
  });
  servers.push(child);
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.stdout.on("data", (chunk) => {
      const match = /Open (\S+)/.exec(String(chunk));
      if (match) {
        resolve(match[1]);
      }
    });
  });
}

async function node(args) {
  try {
    return (await run(process.execPath, args, { cwd: ROOT })).stdout;
  } catch (error) {
    return error.stdout;
  }
}

before(async () => {
  sentinel = await serve(".");
  demo = await serve("demo_partner");
});

after(() => servers.forEach((child) => child.kill()));

test("the demo site passes the upstream file check with no failing criterion", async () => {
  const output = await node(["conformance/check_site.mjs", demo, "--files-only"]);
  assert.deepEqual(output.split("\n").filter((line) => /^FAIL\s/.test(line)), []);
  assert.match(output, /PASS\s+N6 network.front_agent/);
});

test("Site Sentinel can be called from the demo's origin and shares both reads with it", async () => {
  const output = await node(["skills/agentify-website/scripts/check_partner.mjs", `${sentinel}site_sentinel`, "--origin", demo.replace(/\/$/, "")]);
  assert.match(output, /OK: .* can be called from /);
  assert.match(output, /website action inspect_site, if the partner's bridge shares it/);
  assert.match(output, /website action list_checks, if the partner's bridge shares it/);
  assert.doesNotMatch(output, /ERROR/);
});

test("the demo page and its assets are served", async () => {
  for (const file of ["index.html", "styles.css", "script.js", "site.js", "favicon.svg", "runtime/index.js", "bridge/action-bridge.html"]) {
    assert.equal((await fetch(new URL(file, demo))).status, 200, file);
  }
});
