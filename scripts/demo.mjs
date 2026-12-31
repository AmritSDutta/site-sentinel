// Serve Site Sentinel and the Foxglove Studio demo together, as the demo's links expect:
// Sentinel at http://localhost:8080 and the demo at http://127.0.0.1:8081. Two different
// host names keep the two sites' browser storage apart, as the agentify skill advises for
// linked sites. Stop both with Ctrl+C.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const serve = "skills/agentify-website/scripts/serve_site.mjs";
const servers = [
  ["Site Sentinel", [serve, ".", "--port", "8080", "--open-as", "localhost"]],
  ["Foxglove Studio demo", [serve, "demo_partner", "--port", "8081", "--open-as", "127.0.0.1"]],
].map(([name, args]) => {
  const child = spawn(process.execPath, args, { cwd: root, stdio: ["ignore", "pipe", "inherit"] });
  child.stdout.on("data", (chunk) => {
    const match = /Open (\S+)/.exec(String(chunk));
    if (match) {
      const page = name === "Site Sentinel" ? `${match[1]}sample_site/` : match[1];
      console.log(`${name}: ${page}`);
    }
  });
  child.on("exit", (code) => {
    if (code) {
      console.error(`${name} stopped with code ${code}. Is its port in use?`);
      process.exitCode = code;
      servers.forEach((other) => other.kill());
    }
  });
  return child;
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => servers.forEach((child) => child.kill()));
}
