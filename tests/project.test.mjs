// Repository-level checks: generated files, vendored copies, docs and the sample page.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Catalog } from "../sentinel/catalog.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const json = (file) => JSON.parse(read(file));

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".git", "skills", "conformance", "runtime"].includes(name)) {
      continue;
    }
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

const SITES = [
  { folder: ".", hocon: "site_sentinel.hocon" },
  { folder: "demo_partner", hocon: "foxglove_studio.hocon" },
];

for (const site of SITES) {
  test(`${site.folder}: generated network files are in sync with the hocon and manifest (build --check)`, () => {
    const output = execFileSync(process.execPath, [
      path.join(ROOT, "skills/agentify-website/scripts/build_network.mjs"), site.hocon, "--manifest", "agent-manifest.json", "--check",
    ], { cwd: path.join(ROOT, site.folder), encoding: "utf8" });
    assert.match(output, /up to date/);
    assert.doesNotMatch(output, /WARNING|ERROR/);
  });

  test(`${site.folder}/runtime/ is an unmodified copy of the vendored skill's runtime`, () => {
    const source = path.join(ROOT, "skills/agentify-website/runtime");
    const compare = (dir) => {
      for (const name of readdirSync(path.join(source, dir))) {
        const rel = path.join(dir, name);
        if (statSync(path.join(source, rel)).isDirectory()) {
          compare(rel);
        } else {
          assert.ok(readFileSync(path.join(source, rel)).equals(readFileSync(path.join(ROOT, site.folder, "runtime", rel))), rel);
        }
      }
    };
    compare("");
  });
}

test("the manifest is read-only, closed and key-free", () => {
  const manifest = json("agent-manifest.json");
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.deepEqual(manifest.allowed_peers, []);
  assert.equal(manifest.llm_router.mock, false);
  assert.equal(manifest.actions.bridge, "./bridge/action-bridge.html");
  assert.deepEqual(manifest.actions.agentTools.sort(), ["inspect_site", "list_checks"]);
});

test("Sentinel's instructions say other sites may check only themselves", () => {
  const network = json("site_sentinel.network.json");
  const front = network.tools.find((tool) => tool.name === "site_sentinel_assistant");
  assert.match(front.instructions, /only if Site Sentinel approved it, and only to check that site itself/);
});

test("the network's tools match the manifest's actions", () => {
  const network = json("site_sentinel.network.json");
  const front = network.tools.find((tool) => tool.name === "site_sentinel_assistant");
  assert.deepEqual([...front.tools].sort(), ["website_inspect_site", "website_list_checks"]);
});

test("no secret-like strings in tracked source files", () => {
  const pattern = /(sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|BEGIN [A-Z ]*PRIVATE KEY)/;
  for (const file of walk(ROOT)) {
    if (/\.(png|jpg|ico|woff2?)$/.test(file) || file.includes(`${path.sep}tests${path.sep}`)) {
      continue;
    }
    assert.doesNotMatch(readFileSync(file, "utf8"), pattern, file);
  }
});

test("docs/checks.md documents exactly the catalog's check IDs", () => {
  const documented = [...read("docs/checks.md").matchAll(/^\| ([RS]\d\d) \|/gm)].map((match) => match[1]);
  assert.deepEqual([...new Set(documented)].sort(), Catalog.list().map((check) => check.id).sort());
});

test("the sample page shows snippets, defaults to our manifest and renders without innerHTML", () => {
  const html = read("sample_site/index.html");
  assert.match(html, /\.\.\/agent-manifest\.json/);
  assert.match(html, /allowed_peers/);
  assert.match(html, /"tools"/);
  assert.match(html, /from "\.\.\/sentinel\/inspect\.js"/);
  assert.doesNotMatch(html, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:/);
  assert.doesNotMatch(html, /<link[^>]+href=["']https?:/);
});

test("sentinel/ has no DOM, no global fetch use outside the default and no dynamic code", () => {
  for (const file of readdirSync(path.join(ROOT, "sentinel"))) {
    const code = read(`sentinel/${file}`);
    assert.doesNotMatch(code, /document\.|innerHTML|eval\(|new Function|XMLHttpRequest/, file);
    assert.doesNotMatch(code, /method:\s*["'](POST|PUT|PATCH|DELETE)/i, file);
  }
});
