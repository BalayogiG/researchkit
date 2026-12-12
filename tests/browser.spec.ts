import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { registry } from "../registry";
for (const width of [390, 1366])
  test("layout " + width, async ({ page }) => {
    page.on("pageerror", (err) => console.log(err.stack));
    await page.setViewportSize({ width, height: 920 });
    for (const path of ["/", ...registry.map((t) => t.route)]) {
      await page.goto("http://127.0.0.1:8187" + path);
      await page.waitForTimeout(240);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (path === "/") {
        await page.screenshot({ path: "/tmp/home" + width + ".png" });
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(results.violations.map((x) => x.id)).toEqual([]);
        await page.getByRole("searchbox").fill("latex table");
        await expect(page.locator("article")).toHaveCount(1);
      } else {
        await expect(page.locator(".panel")).toHaveCount(2);
        if (!["/figure/", "/pdf/", "/stats/", "/sample/"].includes(path))
          await expect(
            page.locator(".panel").last().getByRole("alert"),
          ).toHaveCount(0);
        if (path === "/figure/")
          await page.getByText("Generate figure", { exact: true }).click();
        if (path === "/pdf/") {
          await page.getByText("Load example PDF").click();
          await page.getByLabel(/Redactions from/).fill("1,0,15,100,22");
        }
        if (["/stats/", "/sample/"].includes(path))
          await page.getByText("Calculate on server").click();
        {
          const promise = page.waitForEvent("download", { timeout: 6000 });
          await page.getByText("Export", { exact: true }).click();
          expect(await (await promise).failure()).toBeNull();
        }
      }
    }
  });
test("offline drafts and favourites", async ({ page, context }) => {
  page.on("pageerror", (err) => console.log(err.message));
  page.on("requestfailed", (r) => console.log("failed", r.url()));
  test.setTimeout(15000);
  await page.goto("http://127.0.0.1:8187/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.getByText("Rebuttal Builder").click();
  await page.getByLabel("Letter title").fill("Offline test");
  await page.getByRole("button", { name: "Favourite" }).click();
  await page.waitForTimeout(200);
  await page.reload();
  await expect(page.getByLabel("Letter title")).toHaveValue("Offline test");
  await expect(page.getByRole("button", { name: "Favourite" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("CSV import, DOCX and dark mode", async ({ page }) => {
  await page.goto("http://127.0.0.1:8187/table/");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/samples/figure.csv");
  await expect(page.getByLabel("Row 1 column 1")).toHaveValue("Time");
  await page.getByLabel("Toggle theme").click();
  await page.goto("http://127.0.0.1:8187/rebuttal/");
  await expect(page.locator("html")).toHaveClass("dark");
  await page.getByLabel("Export format").selectOption("DOCX");
  const [d] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("Export", { exact: true }).click(),
  ]);
  expect(d.suggestedFilename()).toMatch(/docx$/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((x) => x.id)).toEqual([]);
});
