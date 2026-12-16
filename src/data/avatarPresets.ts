import type { Accessory, Avatar, HairStyle, SkinTone } from "../types";

export const SKIN_TONES: { id: SkinTone; color: string; label: string }[] = [
  { id: "light", color: "#F5D9B8", label: "อ่อน" },
  { id: "tan", color: "#D9A066", label: "แทน" },
  { id: "brown", color: "#A9703C", label: "น้ำตาล" },
  { id: "dark", color: "#6B4423", label: "เข้ม" },
];

export const SHIRT_COLORS: string[] = [
  "#39C6D8",
  "#8875E8",
  "#F5C76B",
  "#91D9C1",
  "#F87171",
  "#60A5FA",
  "#FBBF24",
  "#34D399",
];

export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: "short", label: "สั้น" },
  { id: "bun", label: "มวย" },
  { id: "curly", label: "หยิก" },
  { id: "none", label: "ไม่มี" },
];

export const HAIR_COLORS: string[] = ["#1F2937", "#6B4423", "#E8C27A", "#B65C3F", "#D1D5DB"];

export const ACCESSORIES: { id: Accessory; label: string }[] = [
  { id: "none", label: "ไม่มี" },
  { id: "cap", label: "หมวก" },
  { id: "glasses", label: "แว่น" },
  { id: "headphones", label: "หูฟัง" },
  { id: "backpack", label: "เป้" },
];

export const DEFAULT_AVATAR: Avatar = {
  skinTone: "light",
  shirtColor: SHIRT_COLORS[0],
  hairStyle: "short",
  hairColor: HAIR_COLORS[0],
  accessory: "none",
};

export function randomAvatar(): Avatar {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  return {
    skinTone: pick(SKIN_TONES).id,
    shirtColor: pick(SHIRT_COLORS),
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_COLORS),
    accessory: pick(ACCESSORIES).id,
  };
}

export function skinToneColor(tone: SkinTone): string {
  return SKIN_TONES.find((t) => t.id === tone)?.color ?? SKIN_TONES[0].color;
}
