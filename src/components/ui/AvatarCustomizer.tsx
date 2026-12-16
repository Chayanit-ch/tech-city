import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bounds, useBounds, ContactShadows } from "@react-three/drei";
import { Shuffle, Check } from "lucide-react";
import * as THREE from "three";
import Character from "../character/Character";
import type { Avatar } from "../../types";
import {
  SKIN_TONES,
  SHIRT_COLORS,
  HAIR_STYLES,
  HAIR_COLORS,
  ACCESSORIES,
  randomAvatar,
} from "../../data/avatarPresets";
import { playSfx } from "../../utils/audio";
import { useGameStore } from "../../store/gameStore";

const RETURN_TO_REST_MS = 2000;
// The character model's front (face, glasses at z≈+0.21) points toward +Z,
// and the preview camera sits on the +Z axis — so rotation.y=0 looks the
// avatar dead in the eye. A fixed ~25° yaw gives the "3/4 view" look instead
// of either a flat front-on or profile shot.
const REST_YAW = THREE.MathUtils.degToRad(25);
const RETURN_EASE_RATE = 4; // higher = snaps back to REST_YAW faster
const HOP_DURATION_S = 0.45;
const HOP_HEIGHT = 0.12;

/** Re-fits the Bounds camera whenever the avatar's silhouette could have changed. */
function RefitOnChange({ watch }: { watch: unknown }) {
  const api = useBounds();
  useEffect(() => {
    api.refresh().clip().fit();
    // Re-run only when the watched value changes identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch]);
  return null;
}

/** Shortest signed angular difference from `a` to `b`, wrapped to [-π, π] so the return-to-rest ease never spins the long way around after a multi-turn drag. */
function angleDiff(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Rests at a fixed 3/4-view yaw; drag to rotate freely; eases back to the rest angle 2s after release. Also plays a quick "happy hop" when hopTrigger increments. */
function Turntable({ children, hopTrigger }: { children: React.ReactNode; hopTrigger: number }) {
  const group = useRef<THREE.Group>(null);
  const rotationRef = useRef(REST_YAW);
  const draggingRef = useRef(false);
  const lastDragEndRef = useRef(0);
  const hopStartRef = useRef<number | null>(null);
  const isFirstHop = useRef(true);
  const { gl } = useThree();

  useEffect(() => {
    if (isFirstHop.current) {
      isFirstHop.current = false;
      return;
    }
    hopStartRef.current = performance.now();
  }, [hopTrigger]);

  useEffect(() => {
    const el = gl.domElement;
    let startX = 0;
    let startRotation = 0;
    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      startX = e.clientX;
      startRotation = rotationRef.current;
      el.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      rotationRef.current = startRotation + (e.clientX - startX) * 0.012;
    };
    const endDrag = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      lastDragEndRef.current = performance.now();
    };
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    const prevTouchAction = el.style.touchAction;
    const prevCursor = el.style.cursor;
    el.style.touchAction = "none";
    el.style.cursor = "grab";
    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
      el.style.touchAction = prevTouchAction;
      el.style.cursor = prevCursor;
    };
  }, [gl]);

  useFrame((_, delta) => {
    const now = performance.now();
    if (!draggingRef.current && now - lastDragEndRef.current > RETURN_TO_REST_MS) {
      const diff = angleDiff(rotationRef.current, REST_YAW);
      if (Math.abs(diff) > 0.002) {
        rotationRef.current += diff * Math.min(1, delta * RETURN_EASE_RATE);
      } else {
        rotationRef.current = REST_YAW;
      }
    }
    if (!group.current) return;
    group.current.rotation.y = rotationRef.current;
    if (hopStartRef.current !== null) {
      const t = (now - hopStartRef.current) / 1000;
      if (t > HOP_DURATION_S) {
        hopStartRef.current = null;
        group.current.position.y = 0;
      } else {
        group.current.position.y = Math.sin((t / HOP_DURATION_S) * Math.PI) * HOP_HEIGHT;
      }
    }
  });

  return <group ref={group}>{children}</group>;
}

function PreviewScene({ avatar, hopTrigger }: { avatar: Avatar; hopTrigger: number }) {
  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[2, 3, 2]} intensity={1.3} />
      <directionalLight position={[-2, 1, -1]} intensity={0.3} />
      <Bounds fit clip observe margin={1.25}>
        <RefitOnChange watch={avatar} />
        <Turntable hopTrigger={hopTrigger}>
          <Character avatar={avatar} forceIdle />
        </Turntable>
      </Bounds>
      <ContactShadows position={[0, -0.05, 0]} opacity={0.45} blur={2.6} scale={3.2} far={2} resolution={256} color="#000814" />
    </>
  );
}

/** Standalone 3D avatar preview: auto-framed (head/hair/accessories always fully visible), turntable, idle bob, happy-hop on change, ground shadow, random button. */
export function AvatarPreview({
  avatar,
  onChange,
  className = "",
}: {
  avatar: Avatar;
  onChange: (avatar: Avatar) => void;
  className?: string;
}) {
  const [hopTrigger, setHopTrigger] = useState(0);
  const isFirstChange = useRef(true);

  useEffect(() => {
    if (isFirstChange.current) {
      isFirstChange.current = false;
      return;
    }
    setHopTrigger((n) => n + 1);
  }, [avatar]);

  return (
    <div className={`relative w-full h-full rounded-xl bg-gradient-to-b from-[#1c2b52] to-[#101B35] overflow-hidden ${className}`}>
      <Canvas camera={{ position: [0, 1.0, 2.2], fov: 30 }} dpr={[1, 1.5]}>
        <PreviewScene avatar={avatar} hopTrigger={hopTrigger} />
      </Canvas>
      <button
        onClick={() => {
          playSfx("shuffle", useGameStore.getState().muted);
          onChange(randomAvatar());
        }}
        className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur flex items-center justify-center active:scale-95 transition"
        aria-label="สุ่มรูปลักษณ์"
      >
        <Shuffle size={18} />
      </button>
    </div>
  );
}

function Swatch({
  color,
  active,
  onClick,
  label,
}: {
  color: string;
  active: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1 shrink-0 w-12">
      <span
        className={`relative w-10 h-10 rounded-full border-2 transition ${
          active ? "border-white scale-110" : "border-white/20 hover:border-white/50"
        }`}
        style={{ background: color }}
      >
        {active && (
          <span className="absolute inset-0 flex items-center justify-center">
            <Check size={14} className="text-white drop-shadow" />
          </span>
        )}
      </span>
      {label && <span className="text-[10px] text-white/60 text-center leading-tight">{label}</span>}
    </button>
  );
}

function ChoiceChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-lg text-xs font-medium transition ${
        active ? "bg-[#39C6D8] text-[#101B35]" : "bg-white/10 hover:bg-white/20 text-white"
      }`}
    >
      {label}
    </button>
  );
}

type TabId = "skin" | "shirt" | "hair" | "accessory";
const TABS: { id: TabId; label: string }[] = [
  { id: "skin", label: "ผิว" },
  { id: "shirt", label: "เสื้อ" },
  { id: "hair", label: "ผม" },
  { id: "accessory", label: "เครื่องประดับ" },
];

/** Standalone compact tabbed options editor: ผิว | เสื้อ | ผม | เครื่องประดับ. */
export function AvatarOptions({ avatar, onChange }: { avatar: Avatar; onChange: (avatar: Avatar) => void }) {
  const [tab, setTab] = useState<TabId>("skin");
  const muted = useGameStore((s) => s.muted);

  const pop = (variant: number) => playSfx("pop", muted, variant);

  return (
    <div className="flex flex-col gap-3 min-h-0">
      <div className="flex gap-1 p-1 rounded-xl bg-white/5 shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              playSfx("click", muted);
              setTab(t.id);
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
              tab === t.id ? "bg-[#39C6D8] text-[#101B35]" : "text-white/60 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "skin" && (
        <div className="flex flex-wrap gap-3">
          {SKIN_TONES.map((t, i) => (
            <Swatch
              key={t.id}
              color={t.color}
              label={t.label}
              active={avatar.skinTone === t.id}
              onClick={() => {
                pop(i);
                onChange({ ...avatar, skinTone: t.id });
              }}
            />
          ))}
        </div>
      )}

      {tab === "shirt" && (
        <div className="flex flex-wrap gap-3">
          {SHIRT_COLORS.map((c, i) => (
            <Swatch
              key={c}
              color={c}
              active={avatar.shirtColor === c}
              onClick={() => {
                pop(i);
                onChange({ ...avatar, shirtColor: c });
              }}
            />
          ))}
        </div>
      )}

      {tab === "hair" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {HAIR_STYLES.map((h, i) => (
              <ChoiceChip
                key={h.id}
                label={h.label}
                active={avatar.hairStyle === h.id}
                onClick={() => {
                  pop(i);
                  onChange({ ...avatar, hairStyle: h.id });
                }}
              />
            ))}
          </div>
          <p className="text-[10px] text-white/40 font-medium">สีผม</p>
          <div className="flex flex-wrap gap-3">
            {HAIR_COLORS.map((c, i) => (
              <Swatch
                key={c}
                color={c}
                active={avatar.hairColor === c}
                onClick={() => {
                  pop(i);
                  onChange({ ...avatar, hairColor: c });
                }}
              />
            ))}
          </div>
        </div>
      )}

      {tab === "accessory" && (
        <div className="flex flex-wrap gap-2">
          {ACCESSORIES.map((a, i) => (
            <ChoiceChip
              key={a.id}
              label={a.label}
              active={avatar.accessory === a.id}
              onClick={() => {
                pop(i);
                onChange({ ...avatar, accessory: a.id });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Combined preview-over-options stack, for simpler (non-split-layout) usages like the in-lobby avatar editor. */
export default function AvatarCustomizer({
  avatar,
  onChange,
}: {
  avatar: Avatar;
  onChange: (avatar: Avatar) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <AvatarPreview avatar={avatar} onChange={onChange} className="h-48" />
      <AvatarOptions avatar={avatar} onChange={onChange} />
    </div>
  );
}
