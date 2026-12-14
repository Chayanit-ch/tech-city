import { useRef, useState } from "react";
import { setJoystickVector, resetJoystick, touchInteract } from "../../systems/inputState";
import { useGameStore } from "../../store/gameStore";
import { useIsTouchDevice } from "../../hooks/useIsTouchDevice";

const MAX_RADIUS = 42;

export default function MobileControls() {
  const isTouch = useIsTouchDevice();
  const activeMission = useGameStore((s) => s.activeMission);
  const paused = useGameStore((s) => s.paused);
  const nearbyZoneId = useGameStore((s) => s.nearbyZoneId);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);
  const touchId = useRef<number | null>(null);

  if (!isTouch || activeMission || paused) return null;

  const handleStart = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    touchId.current = touch.identifier;
  };

  const updateFromTouch = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    setJoystickVector(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const handleMove = (e: React.TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === touchId.current) {
        updateFromTouch(t.clientX, t.clientY);
      }
    }
  };

  const handleEnd = (e: React.TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === touchId.current) {
        touchId.current = null;
        setKnob({ x: 0, y: 0 });
        resetJoystick();
      }
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      <div
        ref={baseRef}
        className="absolute bottom-8 left-8 w-28 h-28 rounded-full bg-white/10 border border-white/20 pointer-events-auto touch-none"
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
        onTouchCancel={handleEnd}
      >
        <div
          className="absolute w-14 h-14 rounded-full bg-white/30 border border-white/40 top-1/2 left-1/2"
          style={{ transform: `translate(-50%,-50%) translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      <button
        className={`absolute bottom-10 right-8 w-20 h-20 rounded-full font-bold text-sm pointer-events-auto touch-none flex items-center justify-center transition-transform active:scale-90 ${
          nearbyZoneId
            ? "bg-gradient-to-br from-[#F5C76B] to-[#39C6D8] text-[#101B35] shadow-lg shadow-cyan-500/30 animate-floatUp"
            : "bg-white/15 text-white/70"
        }`}
        onTouchStart={(e) => {
          e.preventDefault();
          touchInteract.pressed = true;
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          touchInteract.pressed = false;
        }}
      >
        {nearbyZoneId ? "เข้าสู่ภารกิจ" : "โต้ตอบ"}
      </button>
    </div>
  );
}
