import { useEffect, useRef } from "react";

export interface KeyState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  interact: boolean;
  jump: boolean;
  pause: boolean;
}

// e.code is layout-independent (physical key position), unlike e.key which
// produces "ไ ฟ ห ก" etc. on a Thai layout instead of "w a s d".
const MOVE_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

function emptyState(): KeyState {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    interact: false,
    jump: false,
    pause: false,
  };
}

export function useKeyboard() {
  const state = useRef<KeyState>(emptyState());

  useEffect(() => {
    const resetAll = () => {
      state.current = emptyState();
    };

    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return el?.tagName === "INPUT" || el?.tagName === "TEXTAREA" || el?.isContentEditable;
    };

    const down = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (MOVE_CODES.has(e.code)) e.preventDefault();
      if (e.code === "KeyW" || e.code === "ArrowUp") state.current.forward = true;
      if (e.code === "KeyS" || e.code === "ArrowDown") state.current.backward = true;
      if (e.code === "KeyA" || e.code === "ArrowLeft") state.current.left = true;
      if (e.code === "KeyD" || e.code === "ArrowRight") state.current.right = true;
      if (e.code === "KeyE") state.current.interact = true;
      if (e.code === "Space") state.current.jump = true;
      if (e.code === "Escape") state.current.pause = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "KeyW" || e.code === "ArrowUp") state.current.forward = false;
      if (e.code === "KeyS" || e.code === "ArrowDown") state.current.backward = false;
      if (e.code === "KeyA" || e.code === "ArrowLeft") state.current.left = false;
      if (e.code === "KeyD" || e.code === "ArrowRight") state.current.right = false;
      if (e.code === "KeyE") state.current.interact = false;
      if (e.code === "Space") state.current.jump = false;
      if (e.code === "Escape") state.current.pause = false;
    };

    // If the window/tab loses focus mid-keypress, the matching keyup never
    // arrives and a direction would otherwise stay "stuck" true forever.
    const onVisibility = () => {
      if (document.hidden) resetAll();
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", resetAll);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", resetAll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return state;
}
