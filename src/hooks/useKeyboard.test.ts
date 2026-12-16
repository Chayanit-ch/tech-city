import { describe, expect, it, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { act, createElement } from "react";
import { useKeyboard, type KeyState } from "./useKeyboard";

interface Harness {
  readonly state: KeyState;
  unmount: () => void;
}

async function mountKeyboard(): Promise<Harness> {
  let captured: { current: KeyState } | null = null;
  function KeyboardHarness() {
    const keys = useKeyboard();
    captured = keys;
    return null;
  }
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root!: Root;
  await act(async () => {
    root = createRoot(container);
    root.render(createElement(KeyboardHarness));
  });
  return {
    // A getter (not a destructured snapshot) so every read reflects the
    // ref's *current* value, same as real callers do every frame.
    get state() {
      return captured!.current;
    },
    unmount: () => {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

describe("useKeyboard", () => {
  it("sets forward true on KeyW down and false on keyup", async () => {
    const h = await mountKeyboard();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "w" }));
    expect(h.state.forward).toBe(true);
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW", key: "w" }));
    expect(h.state.forward).toBe(false);
    h.unmount();
  });

  it("uses e.code so a Thai keyboard layout (different e.key) still moves the player", async () => {
    const h = await mountKeyboard();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "ไ" }));
    expect(h.state.forward).toBe(true);
    h.unmount();
  });

  it("resets every direction flag when the window loses focus", async () => {
    const h = await mountKeyboard();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "w" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyD", key: "d" }));
    expect(h.state.forward).toBe(true);
    expect(h.state.right).toBe(true);
    window.dispatchEvent(new Event("blur"));
    expect(h.state.forward).toBe(false);
    expect(h.state.right).toBe(false);
    h.unmount();
  });

  it("ignores key events while an input/textarea is focused", async () => {
    const h = await mountKeyboard();
    const input = document.createElement("input");
    document.body.appendChild(input);
    const event = new KeyboardEvent("keydown", { code: "KeyW", key: "w" });
    Object.defineProperty(event, "target", { value: input });
    window.dispatchEvent(event);
    expect(h.state.forward).toBe(false);
    input.remove();
    h.unmount();
  });

  it("cleans up its listeners on unmount", async () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const h = await mountKeyboard();
    const addedCount = addSpy.mock.calls.length;
    h.unmount();
    expect(removeSpy.mock.calls.length).toBeGreaterThanOrEqual(Math.min(2, addedCount));
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
