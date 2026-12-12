import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  webServer: {
    command: ".venv/bin/uvicorn server:app --port 8187",
    port: 8187,
  },
});
