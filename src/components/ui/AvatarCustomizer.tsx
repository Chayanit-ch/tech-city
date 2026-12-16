import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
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

function SpinningPreview({ avatar }: { avatar: Avatar }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.6;
  });
  return (
    <group ref={group} position={[0, -0.7, 0]} scale={1.8}>
      <Character avatar={avatar} forceIdle />
    </group>
  );
}

function Swatch({ color, active, onClick }: { color: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`relative w-9 h-9 rounded-full border-2 transition shrink-0 ${
        active ? "border-white scale-110" : "border-white/20 hover:border-white/50"
      }`}
      style={{ background: color }}
    >
      {active && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Check size={14} className="text-white drop-shadow" />
        </span>
      )}
    </button>
  );
}

function OptionRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-white/50 font-medium mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function AvatarCustomizer({
  avatar,
  onChange,
}: {
  avatar: Avatar;
  onChange: (avatar: Avatar) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="w-full h-40 rounded-xl bg-gradient-to-b from-[#1c2b52] to-[#101B35] overflow-hidden relative">
        <Canvas camera={{ position: [0, 0.3, 2.6], fov: 32 }} dpr={[1, 1.5]}>
          <ambientLight intensity={0.8} />
          <directionalLight position={[2, 3, 2]} intensity={1.2} />
          <SpinningPreview avatar={avatar} />
        </Canvas>
        <button
          onClick={() => onChange(randomAvatar())}
          className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur flex items-center justify-center"
          aria-label="สุ่มรูปลักษณ์"
        >
          <Shuffle size={16} />
        </button>
      </div>

      <OptionRow label="สีผิว">
        {SKIN_TONES.map((t) => (
          <Swatch
            key={t.id}
            color={t.color}
            active={avatar.skinTone === t.id}
            onClick={() => onChange({ ...avatar, skinTone: t.id })}
          />
        ))}
      </OptionRow>

      <OptionRow label="สีเสื้อ">
        {SHIRT_COLORS.map((c) => (
          <Swatch key={c} color={c} active={avatar.shirtColor === c} onClick={() => onChange({ ...avatar, shirtColor: c })} />
        ))}
      </OptionRow>

      <OptionRow label="ทรงผม">
        {HAIR_STYLES.map((h) => (
          <button
            key={h.id}
            onClick={() => onChange({ ...avatar, hairStyle: h.id })}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              avatar.hairStyle === h.id ? "bg-[#39C6D8] text-[#101B35]" : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            {h.label}
          </button>
        ))}
      </OptionRow>

      <OptionRow label="สีผม">
        {HAIR_COLORS.map((c) => (
          <Swatch key={c} color={c} active={avatar.hairColor === c} onClick={() => onChange({ ...avatar, hairColor: c })} />
        ))}
      </OptionRow>

      <OptionRow label="เครื่องประดับ">
        {ACCESSORIES.map((a) => (
          <button
            key={a.id}
            onClick={() => onChange({ ...avatar, accessory: a.id })}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              avatar.accessory === a.id ? "bg-[#39C6D8] text-[#101B35]" : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            {a.label}
          </button>
        ))}
      </OptionRow>
    </div>
  );
}
