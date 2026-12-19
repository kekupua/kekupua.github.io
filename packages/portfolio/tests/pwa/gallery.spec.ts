import { expect, test } from "@playwright/test";
import { collection } from "../../src/gallery/collection";

// Exercise the shipped WebGL path in the existing desktop and phone projects.
test.use({
  launchOptions: {
    executablePath: process.env.LEARN_CHROMIUM_PATH,
    args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
  },
});

test("the portfolio only loads the selected sculpt, then reuses its canvas and offline cache", async ({
  page,
  context,
  isMobile,
}) => {
  test.setTimeout(60000);
  const glbs = new Set<string>();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith(".glb")) glbs.add(url.pathname);
  });
  // Sample the submitted frame before the compositor discards its drawing buffer.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const draw = gl.drawElements;
    gl.drawElements = function (...args) {
      draw.apply(this, args);
      const data = this.canvas.dataset;
      if (!data.draws) {
        const center = new Uint8Array(4);
        this.readPixels(
          this.drawingBufferWidth >> 1,
          this.drawingBufferHeight >> 1,
          1,
          1,
          this.RGBA,
          this.UNSIGNED_BYTE,
          center,
        );
        data.alpha = String(center[3]);
      }
      data.draws = String(Number(data.draws || 0) + 1);
    };
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const entry = page.getByRole("link", { name: "Open Tide & Timber" });
  await expect(entry).toHaveAttribute("href", "/gallery/");
  expect(glbs.size).toBe(0);
  await entry.click();
  const canvas = page.locator("canvas");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const draws = () => canvas.evaluate((el) => Number(el.dataset.draws || 0));
  await expect
    .poll(() => canvas.evaluate((el) => Number(el.dataset.alpha || 0)))
    .toBeGreaterThan(100);
  expect([...glbs]).toEqual(["/gallery/jelly-shark.glb"]);
  expect(await canvas.evaluate((c: HTMLCanvasElement) => c.width * c.height)).toBeLessThan(1360000);
  await expect(page.locator(".print img")).toHaveCount(collection.length);
  const before = await draws();
  if (isMobile) await canvas.tap();
  else await canvas.click();
  await expect.poll(draws).toBeGreaterThan(before + 2);
  await button("Reset view").click();
  await canvas.press("ArrowRight");
  await button("Spin").click();
  await button("Pause").click();
  await button("Expand view").click();
  await expect(button("Exit expanded view")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Expand view")).toBeVisible();

  const first = await canvas.elementHandle();
  for (const model of collection.slice(1)) {
    await button(model.name).click();
    await expect(page).toHaveURL(new RegExp("#" + model.id + "$"));
    await expect(button(model.name)).toHaveAttribute("aria-pressed", "true");
    await expect(canvas).toHaveAttribute("tabindex", "0");
    await expect.poll(() => glbs.has("/gallery/" + model.id + ".glb")).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  expect(await first.evaluate((el) => el === document.querySelector("canvas"))).toBe(true);
  await button("Next model").click();
  await expect(button("Poke shark")).toBeEnabled();
  expect(errors).toEqual([]);
  await expect
    .poll(() => page.evaluate(async () => !!(await caches.match("/gallery/jelly-shark.glb"))))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(button("Poke shark")).toBeEnabled();
});

test("narrow screens without WebGL can browse the stills and retry", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { value: () => null });
  });
  await page.goto("/gallery#red-fox");
  await expect(page.getByRole("status")).toContainText("3D unavailable");
  await expect(page.locator(".poster")).toHaveAttribute("alt", "Red Fox");
  await page.getByRole("button", { name: "Previous model" }).click();
  await expect(page.locator(".poster")).toHaveAttribute("alt", "Jelly Shark");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect
    .poll(() => page.locator(".poster").evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.endsWith(".glb") || r.name.includes("/viewer-")),
    ),
  ).toBe(false);
});
