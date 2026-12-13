// Test da browser (e2e/*.spec.js): `npm run e2e`.
//
// Servono, prima di lanciarli:
//  1. il backend su http://localhost:8080 (con PostgreSQL), appena avviato:
//     i test registrano 3 utenti e il backend ne accetta 3 all'ora per IP;
//  2. la build del frontend che punta a quel backend:
//     VITE_API_URL=http://localhost:8080 npm run build
// In GitHub Actions lo fa .github/workflows/controlli.yml.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.js",
  timeout: 90_000,
  workers: 1,
  retries: 0,   // ogni tentativo registra utenti nuovi: il backend ne accetta 3 all'ora
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:4173",
    ...devices["Pixel 7"],
    locale: "it-IT",
    trace: "off",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "node e2e/server.mjs",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
