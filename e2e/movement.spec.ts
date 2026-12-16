import { test, expect } from "@playwright/test";
import { startSoloRunDirect, getPlayerPos } from "./helpers";

async function holdKey(page: import("@playwright/test").Page, code: string, key: string, ms: number) {
  await page.evaluate(
    ({ code, key }) => window.dispatchEvent(new KeyboardEvent("keydown", { code, key, bubbles: true })),
    { code, key }
  );
  await page.waitForTimeout(ms);
  await page.evaluate(
    ({ code, key }) => window.dispatchEvent(new KeyboardEvent("keyup", { code, key, bubbles: true })),
    { code, key }
  );
  await page.waitForTimeout(100);
}

function dist(a: [number, number], b: [number, number]) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function normalized(a: [number, number], b: [number, number]): [number, number] {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz) || 1;
  return [dx / len, dz / len];
}

test.describe("camera-relative movement", () => {
  test("pressing W moves the player away from the camera, even after rotating the camera", async ({ page }) => {
    await startSoloRunDirect(page, "movetest");
    const canvas = page.locator("canvas").first();
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    if (!box) throw new Error("canvas not found");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;

    const pos0 = await getPlayerPos(page);
    expect(pos0).not.toBeNull();

    await holdKey(page, "KeyW", "w", 500);
    const pos1 = await getPlayerPos(page);
    expect(pos1).not.toBeNull();
    expect(dist(pos0!, pos1!)).toBeGreaterThan(0.3); // sanity: it actually moved
    const dirBefore = normalized(pos0!, pos1!);

    // Rotate the camera ~180° by dragging across the canvas a few times.
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(cx + 150, cy);
      await page.mouse.down();
      await page.mouse.move(cx - 150, cy, { steps: 10 });
      await page.mouse.up();
    }
    await page.waitForTimeout(200);

    const pos2 = await getPlayerPos(page);
    await holdKey(page, "KeyW", "w", 500);
    const pos3 = await getPlayerPos(page);
    expect(dist(pos2!, pos3!)).toBeGreaterThan(0.3);
    const dirAfter = normalized(pos2!, pos3!);

    // After a ~180° camera rotation, "forward" should point roughly the
    // opposite way in world space — this is exactly the bug that was fixed:
    // movement used to stay world-fixed regardless of camera orientation.
    const dot = dirBefore[0] * dirAfter[0] + dirBefore[1] * dirAfter[1];
    expect(dot).toBeLessThan(-0.3);
  });

  test("a Thai keyboard layout (different e.key, same e.code) still moves the player", async ({ page }) => {
    await startSoloRunDirect(page, "thaitest");
    const pos0 = await getPlayerPos(page);
    expect(pos0).not.toBeNull();

    // On a Thai layout, physically pressing "W" produces key:"ไ" — only
    // e.code ("KeyW") is layout-independent and must be what the game reads.
    await holdKey(page, "KeyW", "ไ", 500);
    const pos1 = await getPlayerPos(page);
    expect(dist(pos0!, pos1!)).toBeGreaterThan(0.3);
  });

  test("losing window focus mid-press doesn't leave movement stuck", async ({ page }) => {
    await startSoloRunDirect(page, "blurtest");
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "w", bubbles: true })));
    await page.waitForTimeout(200);
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await page.waitForTimeout(100);
    const posAfterBlur = await getPlayerPos(page);
    await page.waitForTimeout(500);
    const posLater = await getPlayerPos(page);
    // No further movement should happen after blur reset the stuck key, even
    // though we never sent a matching keyup.
    expect(dist(posAfterBlur!, posLater!)).toBeLessThan(0.05);
  });
});
