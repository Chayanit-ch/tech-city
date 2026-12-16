import { test, expect } from "@playwright/test";

/**
 * Full multiplayer room flow (host + several joining players, live
 * projector updates, kick, duplicate-nickname handling, refresh-rejoin).
 *
 * This requires a real Firestore + ADMIN_PIN behind /api/*, which this repo's
 * local `npm run dev` doesn't provide (see firebaseAdmin.ts — it no-ops
 * without real credentials). Run these against a deployed URL instead:
 *
 *   PLAYWRIGHT_BASE_URL=https://your-deploy.vercel.app \
 *   E2E_ADMIN_PIN=<your ADMIN_PIN> npx playwright test e2e/room.spec.ts
 *
 * They're written now so enabling them later is just removing `.skip`.
 */
const LIVE = Boolean(process.env.PLAYWRIGHT_BASE_URL && process.env.E2E_ADMIN_PIN);
const maybeTest = LIVE ? test : test.skip;

maybeTest("host creates a room, 3 players join (one with a duplicate nickname), all appear in the lobby and on /screen", async ({
  browser,
}) => {
  const pin = process.env.E2E_ADMIN_PIN!;
  const hostPage = await (await browser.newContext()).newPage();
  await hostPage.goto("/host");
  await hostPage.getByPlaceholder("PIN ผู้ดูแล").fill(pin);
  await hostPage.getByText("เข้าสู่ระบบ").click();
  await hostPage.getByPlaceholder("ชื่อห้อง (ถ้ามี)").fill("E2E Room");
  await hostPage.getByText("สร้างห้อง").click();
  const roomCode = await hostPage.locator("text=/^[A-Z0-9]{4,8}$/").first().textContent();
  expect(roomCode).toBeTruthy();

  const screenPage = await (await browser.newContext()).newPage();
  await screenPage.goto(`/screen?room=${roomCode}`);

  const names = ["Somchai", "Somsri", "somchai"]; // 3rd is a case-variant duplicate of the 1st
  const playerPages = [];
  for (const name of names) {
    const p = await (await browser.newContext({ hasTouch: true })).newPage();
    await p.goto(`/?room=${roomCode}`);
    await p.getByPlaceholder(/ชื่อเล่น/).fill(name);
    await p.getByText("เข้าร่วมห้อง").click();
    playerPages.push(p);
  }

  for (const p of playerPages) {
    await expect(p.getByText("ห้องรอเริ่มเกม")).toBeVisible({ timeout: 10_000 });
  }
  // The duplicate nickname should have been suffixed, not rejected or merged.
  const rosterNames = await playerPages[0].locator("text=/Somchai|Somsri/").allTextContents();
  expect(new Set(rosterNames).size).toBeGreaterThanOrEqual(2);

  await expect(screenPage.getByText(/เข้าร่วมแล้ว 3 คน/)).toBeVisible({ timeout: 10_000 });

  await hostPage.getByText(/เริ่มเกม/).click();
  for (const p of playerPages) {
    await expect(p.getByText(/^[0-9]$|^ไป!$/)).toBeVisible({ timeout: 10_000 });
    await expect(p.locator("canvas").first()).toBeVisible({ timeout: 10_000 });
  }

  // A refresh mid-lobby/game should rejoin the same player, not duplicate them.
  await playerPages[0].reload();
  await expect(screenPage.getByText(/เข้าร่วมแล้ว 3 คน|LIVE RANKING/)).toBeVisible({ timeout: 10_000 });

  for (const p of playerPages) await p.close();
  await screenPage.close();
  await hostPage.close();
});

maybeTest("a partially-typed room code (1-3 characters) never joins a room", async ({ page }) => {
  await page.goto("/");
  await page.getByText("เข้าร่วมห้องเรียน").click();
  const boxes = page.locator("input").filter({ hasText: "" });
  await boxes.nth(0).fill("A");
  await expect(page.getByText("ถัดไป")).toBeDisabled();
});
