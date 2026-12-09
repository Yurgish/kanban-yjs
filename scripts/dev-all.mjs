// Starts the y-websocket relay and the Vite dev server together (`npm run dev:all`).
// Output lines are prefixed with the process name. Ctrl+C or either process
// exiting stops both. No extra dependency: plain node:child_process.
import { spawn } from "node:child_process";

const tasks = [
  { name: "server", script: "server", color: 35 },
  { name: "vite", script: "dev", color: 36 },
];

const children = tasks.map(({ name, script, color }) => {
  // One command string: with `shell: true` (npm is npm.cmd on Windows) Node
  // deprecates passing an argument array.
  const child = spawn(`npm run --silent ${script}`, { shell: true });
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, out) => {
    let rest = "";
    stream.on("data", (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/);
      rest = lines.pop() ?? "";
      for (const line of lines) out.write(`${prefix}${line}\n`);
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on("exit", (code) => {
    console.log(`${prefix}exited with code ${code ?? "null"}`);
    stopAll(code ?? 0);
  });
  return child;
});

let stopping = false;
function stopAll(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null) continue;
    // With `shell: true`, kill() would stop only the shell on Windows.
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
    } else {
      child.kill("SIGTERM");
    }
  }
  process.exitCode = code;
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
