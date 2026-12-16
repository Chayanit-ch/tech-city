import type { Page } from "@playwright/test";

/** Reads the dev-only E2E store hook (see src/main.tsx). Only valid against `npm run dev`. */
export async function getStoreState(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __E2E_STORE__?: { getState: () => unknown } };
    return w.__E2E_STORE__?.getState();
  });
}

export async function setStoreState(page: Page, patch: Record<string, unknown>) {
  await page.evaluate((p) => {
    const w = window as unknown as { __E2E_STORE__?: { setState: (p: Record<string, unknown>) => void } };
    w.__E2E_STORE__?.setState(p);
  }, patch);
}

export async function getPlayerPos(page: Page): Promise<[number, number] | null> {
  return page.evaluate(() => {
    const w = window as unknown as { __E2E_PLAYER_POS__?: [number, number] };
    return w.__E2E_PLAYER_POS__ ?? null;
  });
}

/** Starts a solo run directly through the store, skipping the landing UI, for tests that
 *  aren't specifically exercising the landing/join flow. */
export async function startSoloRunDirect(page: Page, nickname: string) {
  await page.goto("/");
  await page.waitForFunction(() => Boolean((window as unknown as { __E2E_STORE__?: unknown }).__E2E_STORE__));
  await page.evaluate((name) => {
    const w = window as unknown as { __E2E_STORE__: { getState: () => any } };
    const s = w.__E2E_STORE__.getState();
    s.setNickname(name);
    s.startSoloRun();
    w.__E2E_STORE__.setState({ screen: "game" });
  }, nickname);
  await page.waitForFunction(() => Boolean((window as unknown as { __E2E_PLAYER_POS__?: unknown }).__E2E_PLAYER_POS__), {
    timeout: 10_000,
  });
  await page.waitForTimeout(300);
}
