import { Glasses, Headphones, PocketKnife, Backpack } from "lucide-react";
import type { Avatar } from "../../types";
import { skinToneColor } from "../../data/avatarPresets";

const ACCESSORY_ICON: Partial<Record<Avatar["accessory"], typeof Glasses>> = {
  glasses: Glasses,
  headphones: Headphones,
  cap: PocketKnife,
  backpack: Backpack,
};

export default function AvatarBadge({ avatar, size = 40 }: { avatar: Avatar; size?: number }) {
  const Icon = ACCESSORY_ICON[avatar.accessory];
  return (
    <div
      className="relative rounded-full flex items-center justify-center shrink-0"
      style={{ width: size, height: size, background: avatar.shirtColor }}
    >
      <div
        className="rounded-full"
        style={{ width: size * 0.55, height: size * 0.55, background: skinToneColor(avatar.skinTone) }}
      />
      {avatar.hairStyle !== "none" && (
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full"
          style={{ width: size * 0.5, height: size * 0.28, background: avatar.hairColor }}
        />
      )}
      {Icon && (
        <div
          className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[#101B35] flex items-center justify-center"
          style={{ width: size * 0.42, height: size * 0.42 }}
        >
          <Icon size={size * 0.26} className="text-white" />
        </div>
      )}
    </div>
  );
}
