import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  copyFile,
  mkdtemp,
  readFile,
  readdir,
  rm,
  rmdir,
} from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const host = "127.0.0.1";
const binary = process.platform === "win32" ? "fluxos.exe" : "fluxos";
const dist = resolve("../../internal/web/dist");
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};

async function freePort() {
  const socket = createServer();
  socket.listen(0, host);
  await once(socket, "listening");
  const { port } = socket.address();
  socket.close();
  await once(socket, "close");
  return port;
}

async function checkBundle(origin) {
  const assets = await readdir(join(dist, "assets"));
  for (const name of ["theme.js", "licenses.txt", "notices.txt"]) {
    assert(assets.includes(name), "Missing production asset " + name);
  }
  const licences = await readFile(join(dist, "assets/licenses.txt"), "utf8");
  assert(licences.includes("SIL OPEN FONT LICENSE Version 1.1"));
  assert(licences.includes("The Inter Project Authors"));
  for (const filename of [
    "index.html",
    ...assets.map((name) => "assets/" + name),
  ]) {
    const url = filename === "index.html" ? "/" : "/" + filename;
    const response = await fetch(origin + url, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 200, url);
    assert.equal(
      response.headers.get("content-type")?.split(";")[0],
      types[extname(filename)],
      url,
    );
    const content = Buffer.from(await response.arrayBuffer());
    assert(
      content.equals(await readFile(join(dist, filename))),
      "Embedded file differs from " + filename,
    );
  }
  for (const route of [
    "/assets/",
    "/assets/missing.js",
    "/api/v1/session",
    "/" + binary,
  ]) {
    const response = await fetch(origin + route, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 404, route);
    assert.equal((await response.text()).trim(), "404 page not found");
  }
  console.log(
    "Standalone preview served HTML and " +
      assets.length +
      " matching assets. All four missing routes returned 404.",
  );
}

async function run(directory) {
  const executable = join(directory, binary);
  await copyFile(resolve("../../bin", binary), executable);
  const port = await freePort();
  const origin = "http://" + host + ":" + port;
  const child = spawn(executable, [], {
    cwd: directory,
    env: { ...process.env, PATH: "", FLUXOS_PORT: String(port) },
    windowsHide: true,
  });
  await once(child, "spawn");
  const exited = once(child, "exit");
  let output = "";
  child.stderr.on("data", (chunk) => {
    output += chunk;
  });
  try {
    const deadline = Date.now() + 10000;
    while (!output.includes("listening at " + origin)) {
      if (child.exitCode !== null || Date.now() >= deadline) {
        throw Error("Standalone preview failed to start. " + output);
      }
      await delay(25);
    }
    await checkBundle(origin);
  } finally {
    if (child.exitCode === null) child.kill("SIGTERM");
    const forceStop = setTimeout(() => child.kill("SIGKILL"), 7000);
    const [code] = await exited;
    clearTimeout(forceStop);
    // Windows implements child.kill() with TerminateProcess.
    if (process.platform !== "win32")
      assert.equal(code, 0, "Graceful shutdown failed");
  }
}

const directory = await mkdtemp(join(tmpdir(), "fluxos-smoke-"));
try {
  await run(directory);
} finally {
  await rm(join(directory, binary), { force: true });
  await rmdir(directory);
}
