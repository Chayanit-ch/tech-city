import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { AvatarPreview, AvatarOptions } from "./AvatarCustomizer";
import { playSfx } from "../../utils/audio";
import { useGameStore } from "../../store/gameStore";
import type { Avatar } from "../../types";

export type AvatarStudioMode = "solo" | "join" | "lobby";

interface NicknameField {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  onEnter?: () => void;
}

const CTA_LABEL: Record<AvatarStudioMode, string> = {
  solo: "เริ่มเกม",
  join: "เข้าห้องรอ",
  lobby: "บันทึกตัวละคร",
};

/**
 * ONE avatar editor used by the solo setup screen, the join-room flow, and
 * the in-lobby editor. Fills 100% of whatever sized container it's placed
 * in — the caller is responsible for giving it a definite height (a
 * percentage height against an auto-sized ancestor resolves to nothing,
 * which was the original bug behind "the preview only fills the top half").
 */
export default function AvatarStudio({
  mode,
  breadcrumb,
  nickname,
  avatar,
  onAvatarChange,
  error,
  primaryBusy,
  primaryDisabled,
  primaryIcon,
  onPrimary,
}: {
  mode: AvatarStudioMode;
  breadcrumb?: React.ReactNode;
  nickname?: NicknameField;
  avatar: Avatar;
  onAvatarChange: (a: Avatar) => void;
  error?: string | null;
  primaryBusy?: boolean;
  primaryDisabled?: boolean;
  primaryIcon?: React.ReactNode;
  onPrimary: () => void;
}) {
  const muted = useGameStore((s) => s.muted);
  const [savedPulse, setSavedPulse] = useState(false);

  const handlePrimary = () => {
    if (mode === "lobby") {
      playSfx("click", muted);
      setSavedPulse(true);
      window.setTimeout(() => setSavedPulse(false), 1200);
    }
    onPrimary();
  };

  return (
    <div className="w-full h-full flex flex-col sm:flex-row landscape:flex-row">
      {/* LEFT: 3D preview, fills the entire column — nothing empty below it */}
      <div className="w-full h-[42dvh] shrink-0 sm:h-full landscape:h-full sm:flex-1 landscape:flex-1 p-2 sm:p-3 landscape:p-3">
        <AvatarPreview avatar={avatar} onChange={onAvatarChange} className="h-full" />
      </div>

      {/* RIGHT: header (fixed) / tabs+options (scrolling) / CTA (sticky) */}
      <div className="flex-1 sm:flex-[1.1] landscape:flex-[1.1] min-h-0 flex flex-col sm:border-l landscape:border-l border-white/10">
        {(breadcrumb || nickname) && (
          <div className="shrink-0 p-3 sm:p-4 landscape:p-4 flex flex-col gap-2 border-b border-white/10">
            {breadcrumb}
            {nickname && (
              <input
                value={nickname.value}
                onChange={(e) => nickname.onChange(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && nickname.onEnter?.()}
                maxLength={16}
                placeholder={nickname.placeholder}
                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] placeholder:text-white/30 text-white"
                style={{ fontSize: "clamp(0.875rem, 2.2vw, 1rem)" }}
              />
            )}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 landscape:p-4">
          <AvatarOptions avatar={avatar} onChange={onAvatarChange} />
        </div>

        <div
          className="shrink-0 p-3 sm:p-4 landscape:p-4 border-t border-white/10 flex flex-col gap-2"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          {error && <p className="text-red-300 text-xs">{error}</p>}
          <button
            onClick={handlePrimary}
            disabled={primaryBusy || primaryDisabled}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
            style={{ fontSize: "clamp(0.9375rem, 2.4vw, 1.125rem)" }}
          >
            {primaryBusy ? <Loader2 size={20} className="animate-spin" /> : savedPulse ? <Check size={20} /> : primaryIcon}
            {savedPulse ? "บันทึกแล้ว" : CTA_LABEL[mode]}
          </button>
        </div>
      </div>
    </div>
  );
}
