import { defineConfig } from "@playwright/test";

const port = "18090";
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "e2e",
  outputDir: "../../artifacts/playwright",
  reporter: "list",
  workers: 1,
  use: { baseURL, screenshot: "only-on-failure" },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: {
    command:
      process.platform === "win32"
        ? "..\\..\\bin\\fluxos.exe"
        : "../../bin/fluxos",
    env: { FLUXOS_PORT: port },
    url: baseURL,
    timeout: 15000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 7000 },
  },
});
