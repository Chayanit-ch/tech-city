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

const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "]);

export function useKeyboard() {
  const state = useRef<KeyState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    interact: false,
    jump: false,
    pause: false,
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (MOVE_KEYS.has(k)) e.preventDefault();
      if (k === "w" || k === "arrowup") state.current.forward = true;
      if (k === "s" || k === "arrowdown") state.current.backward = true;
      if (k === "a" || k === "arrowleft") state.current.left = true;
      if (k === "d" || k === "arrowright") state.current.right = true;
      if (k === "e") state.current.interact = true;
      if (k === " ") state.current.jump = true;
      if (k === "escape") state.current.pause = true;
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") state.current.forward = false;
      if (k === "s" || k === "arrowdown") state.current.backward = false;
      if (k === "a" || k === "arrowleft") state.current.left = false;
      if (k === "d" || k === "arrowright") state.current.right = false;
      if (k === "e") state.current.interact = false;
      if (k === " ") state.current.jump = false;
      if (k === "escape") state.current.pause = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  return state;
}
