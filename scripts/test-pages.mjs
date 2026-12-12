import { chromium } from "playwright";
import assert from "node:assert/strict";
const site = process.argv[2] || "http://127.0.0.1:8271/researchkit/";
const browser = await chromium.launch();
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 250));
  });
  p.on("requestfailed", (r) => console.log(r.url()));
  await p.goto(site);
  await p.waitForSelector("article");
  assert.equal(await p.locator("article").count(), 15);
  assert.equal(
    await p.locator("article a").first().getAttribute("href"),
    "/researchkit/table/",
  );
  console.log("Directory OK");
  for (const [id, expected] of [
    ["sample", "385"],
    ["stats", "0.165"],
    ["figure", ""],
  ]) {
    await p.goto(site + id + "/");
    await p
      .getByText(id === "figure" ? "Generate figure" : "Calculate locally", {
        exact: true,
      })
      .click();
    await p.waitForFunction(
      () =>
        !document
          .querySelector("[role=status]")
          ?.textContent.includes("Processing"),
      null,
      { timeout: 160000 },
    );
    const report = await p.locator(".panel").last().innerText();
    console.log(id, report.slice(0, 400));
    if (expected) assert(report.includes(expected));
    else {
      await p.waitForSelector("img");
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        p.getByText("Export", { exact: true }).click(),
      ]);
      const fs = await import("node:fs");
      assert(fs.readFileSync(await d.path(), "utf8").includes("<svg"));
    }
  }
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.context().setOffline(true);
  await p.goto(site + "rebuttal/");
  await p.getByLabel("Letter title").waitFor();
  console.log("Offline OK");
} finally {
  await browser.close();
}
