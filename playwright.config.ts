import { defineConfig, devices } from "@playwright/test";
const PORT = 3210;
export default defineConfig({
  testDir: "e2e", timeout: 90_000, workers: 1, retries: 0, reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ }],
  webServer: { command: "npm run build && npm run start", url: `http://localhost:${PORT}/api/health`, timeout: 240_000, reuseExistingServer: false, env: { PORT: String(PORT), PLAYROOM_DB: "memory" } },
});
