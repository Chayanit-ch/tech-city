import { test, expect } from "@playwright/test";
import { getStoreState, setStoreState } from "./helpers";

async function enterMission2(page: import("@playwright/test").Page, nickname: string) {
  await page.goto("/");
  await page.getByText("เล่นคนเดียว").click();
  await page.getByPlaceholder("เช่น นักพัฒนาเมือง99").fill(nickname);
  await page.getByText("มวย").click(); // pick a non-default hair style via the avatar customizer
  await page.getByText("เริ่มเกม").click();
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 10_000 });

  const state = (await getStoreState(page)) as any;
  expect(state.avatar.hairStyle).toBe("bun");
  expect(state.nickname).toBe(nickname);

  await setStoreState(page, { activeMission: "puzzle" });
  await expect(page.getByText(/ลากเทคโนโลยี|ลาก \(หรือแตะ/).first()).toBeVisible({ timeout: 5000 });
  const introButton = page.getByRole("button", { name: /เข้าใจแล้ว|เริ่ม/ }).first();
  if (await introButton.isVisible().catch(() => false)) await introButton.click();

  const dropzones = page.locator("[data-dropzone]");
  await expect(dropzones.first()).toBeVisible({ timeout: 5000 });
  expect(await dropzones.count()).toBe(5);

  const runContent = ((await getStoreState(page)) as any).runContent;
  return runContent.techPairs as { techId: string; label: string }[];
}

async function dragChipToZone(
  page: import("@playwright/test").Page,
  label: string,
  zone: import("@playwright/test").Locator
) {
  // There are two chip trays in the DOM (desktop + mobile sticky), toggled by
  // CSS — only one is ever actually visible, so filter to that one instead
  // of assuming DOM order (`.last()` picked the hidden desktop tray on mobile).
  // Anchored on `.cursor-grab` (unique to the actual draggable chip, not its
  // wrapper row) — with only one chip left, the row's full text collapses to
  // equal that chip's own text, so a plain text-match locator would resolve
  // `.first()` to the non-interactive wrapper instead of the chip itself.
  const chip = page
    .locator("div.cursor-grab:visible")
    .filter({ hasText: new RegExp(`^${label}$`) })
    .first();
  await zone.scrollIntoViewIfNeeded();
  await chip.scrollIntoViewIfNeeded();
  // scrollIntoViewIfNeeded's promise can resolve slightly before a smooth
  // scroll visually settles; wait a beat so boundingBox() below reflects the
  // final position instead of a mid-scroll one.
  await page.waitForTimeout(150);
  const chipBox = await chip.boundingBox();
  const zoneBox = await zone.boundingBox();
  if (!chipBox || !zoneBox) throw new Error(`could not locate chip/zone for ${label}`);
  const startX = chipBox.x + chipBox.width / 2;
  const startY = chipBox.y + chipBox.height / 2;
  const endX = zoneBox.x + zoneBox.width / 2;
  const endY = zoneBox.y + zoneBox.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move((startX + endX) / 2, (startY + endY) / 2, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 5 });
  await page.mouse.up();
}

test.describe("solo play — mission 2 (tech puzzle)", () => {
  test("drag every chip to its correct card, scroll mid-way, and reach the result screen", async ({ page }) => {
    const pairs = await enterMission2(page, "e2e-solo-desktop");

    for (const [i, pair] of pairs.entries()) {
      const zone = page.locator(`[data-dropzone="${pair.techId}"]`);
      if (i === 2) await page.locator(".overflow-y-auto").first().evaluate((el) => el.scrollBy(0, 150));
      await dragChipToZone(page, pair.label, zone);
      await expect(zone).toContainText(pair.label, { timeout: 5000 });
    }

    const confirmBtn = page.getByRole("button", { name: "ยืนยันคำตอบ" }).first();
    await expect(confirmBtn).toBeEnabled({ timeout: 5000 });
    await confirmBtn.click();
    await expect(page.getByText("กลับสู่เมือง")).toBeVisible({ timeout: 5000 });
    await page.getByText("กลับสู่เมือง").click();

    // Fast-forward the other three missions (covered by their own scoring
    // unit tests) to confirm the chain still reaches the result screen.
    const state = (await getStoreState(page)) as any;
    await setStoreState(page, {
      missions: {
        ...state.missions,
        planner: { completed: true, score: 100, answer: { builtTypes: ["hospital", "school"] }, timeSec: 10 },
        detective: {
          completed: true,
          score: 100,
          answer: { irrelevantClueId: null, causeId: null, solutionId: null },
          timeSec: 10,
        },
        future: { completed: true, score: 100, answer: { planId: null, safeguardIds: [] }, timeSec: 10 },
      },
    });
    await expect(page.getByText(/คะแนน/).first()).toBeVisible({ timeout: 10_000 });
  });

  test("tap-to-place works as a drag-free fallback, and a wrong guess shakes instead of getting stuck", async ({
    page,
  }) => {
    const pairs = await enterMission2(page, "e2e-tap-fallback");
    const target = pairs[0];
    const wrongZoneId = pairs[1]?.techId;

    const chip = page
      .locator("div.cursor-grab:visible")
      .filter({ hasText: new RegExp(`^${target.label}$`) })
      .first();
    await chip.click();

    if (wrongZoneId) {
      const wrongZone = page.locator(`[data-dropzone="${wrongZoneId}"]`);
      await wrongZone.click();
      await expect(wrongZone).not.toContainText(target.label);
    }

    await chip.click(); // re-select after a wrong guess — proves it never gets stuck
    const rightZone = page.locator(`[data-dropzone="${target.techId}"]`);
    await rightZone.click();
    await expect(rightZone).toContainText(target.label, { timeout: 5000 });
  });

  test("mobile smoke test: the sticky chip tray renders and a single drag match works", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "desktop is covered by the tests above");

    const pairs = await enterMission2(page, "e2e-mobile-smoke");
    // Sticky tray should be visible without any scrolling.
    await expect(page.locator("div.cursor-grab:visible").filter({ hasText: new RegExp(`^${pairs[0].label}$`) }).first()).toBeInViewport();

    const zone = page.locator(`[data-dropzone="${pairs[0].techId}"]`);
    await dragChipToZone(page, pairs[0].label, zone);
    await expect(zone).toContainText(pairs[0].label, { timeout: 5000 });
  });
});
