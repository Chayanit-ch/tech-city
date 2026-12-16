import { useEffect, useRef, useState, type RefObject } from "react";
import { playSfx } from "../utils/audio";
import { useGameStore } from "../store/gameStore";

const MOVE_THRESHOLD_PX = 6;
const SCROLL_EDGE_PX = 60;
const SCROLL_SPEED_PX = 10;

export interface UseDragDropOptions {
  /** Called once per gesture when the pointer is released over a drop zone. */
  onDrop: (itemId: string, zoneEl: HTMLElement) => void;
  /** Called when a press+release happens without crossing the move threshold — treat as a tap/select. */
  onTap?: (itemId: string) => void;
  dropZoneSelector?: string;
  /** Scrollable ancestor to auto-scroll when dragging near its top/bottom edge. */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  /** Shifts the ghost so it's centered under the pointer instead of top-left anchored. */
  ghostOffset?: { x: number; y: number };
}

/**
 * Drag-and-drop with a portal-friendly ghost: position updates go straight to
 * a DOM ref via requestAnimationFrame (no React state per pointermove), so
 * dragging doesn't re-render the mission behind a full-screen canvas. Only
 * drag-start/drag-end and "which zone is hovered" trigger state updates.
 */
export function useDragDrop({
  onDrop,
  onTap,
  dropZoneSelector = "[data-dropzone]",
  scrollContainerRef,
  ghostOffset = { x: 0, y: 0 },
}: UseDragDropOptions) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoverZoneId, setHoverZoneId] = useState<string | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);

  const posRef = useRef({ x: 0, y: 0 });
  const startRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const draggingIdRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const findZone = (x: number, y: number): HTMLElement | null => {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const zone = (el as HTMLElement).closest?.<HTMLElement>(dropZoneSelector);
      if (zone) return zone;
    }
    return null;
  };

  const tick = () => {
    if (ghostRef.current) {
      const x = posRef.current.x - ghostOffset.x;
      const y = posRef.current.y - ghostOffset.y;
      ghostRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    const sc = scrollContainerRef?.current;
    if (sc) {
      const rect = sc.getBoundingClientRect();
      if (posRef.current.y < rect.top + SCROLL_EDGE_PX) sc.scrollTop -= SCROLL_SPEED_PX;
      else if (posRef.current.y > rect.bottom - SCROLL_EDGE_PX) sc.scrollTop += SCROLL_SPEED_PX;
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const endGesture = (x: number, y: number, shouldDrop: boolean) => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    const id = draggingIdRef.current;
    const wasMoved = movedRef.current;
    draggingIdRef.current = null;
    setDraggingId(null);
    setHoverZoneId(null);
    if (!id) return;
    if (shouldDrop && wasMoved) {
      const zone = findZone(x, y);
      if (zone) {
        playSfx("drop", useGameStore.getState().muted);
        onDrop(id, zone);
      }
    } else if (shouldDrop && !wasMoved) {
      onTap?.(id);
    }
  };

  const startDrag = (e: React.PointerEvent, itemId: string) => {
    cleanupRef.current?.();
    startRef.current = { x: e.clientX, y: e.clientY };
    posRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    draggingIdRef.current = itemId;
    let rafStarted = false;

    const onMove = (ev: PointerEvent) => {
      posRef.current = { x: ev.clientX, y: ev.clientY };
      if (!movedRef.current) {
        const dx = ev.clientX - startRef.current.x;
        const dy = ev.clientY - startRef.current.y;
        if (Math.hypot(dx, dy) > MOVE_THRESHOLD_PX) {
          movedRef.current = true;
          setDraggingId(itemId);
          playSfx("pickup", useGameStore.getState().muted);
          if (!rafStarted) {
            rafStarted = true;
            rafRef.current = requestAnimationFrame(tick);
          }
        }
      }
      if (movedRef.current) {
        const zone = findZone(ev.clientX, ev.clientY);
        setHoverZoneId(zone?.dataset.dropzone ?? null);
      }
    };
    const onUp = (ev: PointerEvent) => endGesture(ev.clientX, ev.clientY, true);
    const onCancel = (ev: PointerEvent) => endGesture(ev.clientX, ev.clientY, false);

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("lostpointercapture", onCancel);
    cleanupRef.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("lostpointercapture", onCancel);
    };
  };

  useEffect(() => () => cleanupRef.current?.(), []);

  return { draggingId, hoverZoneId, ghostRef, startDrag };
}
