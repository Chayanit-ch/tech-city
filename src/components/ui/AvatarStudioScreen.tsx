import AnimatedBackdrop from "./AnimatedBackdrop";
import AvatarStudio, { type AvatarStudioMode } from "./AvatarStudio";
import type { Avatar } from "../../types";

/**
 * Full-viewport chrome around <AvatarStudio> for the solo and join-room
 * flows: the whole screen is fixed (the page itself never scrolls), with a
 * single definite-height panel — width: min(1100px, 94vw), height:
 * min(700px, 92dvh) — centered over the blurred city. A definite height
 * here (not height:auto + max-height) is what lets the preview column's
 * h-full actually resolve to something instead of collapsing.
 */
export default function AvatarStudioScreen({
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
  mode: Extract<AvatarStudioMode, "solo" | "join">;
  breadcrumb: React.ReactNode;
  nickname: { value: string; onChange: (v: string) => void; placeholder: string; onEnter?: () => void };
  avatar: Avatar;
  onAvatarChange: (a: Avatar) => void;
  error?: string | null;
  primaryBusy?: boolean;
  primaryDisabled?: boolean;
  primaryIcon?: React.ReactNode;
  onPrimary: () => void;
}) {
  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 blur-sm scale-105">
        <AnimatedBackdrop />
      </div>
      <div className="absolute inset-0 bg-[#0b1226]/70" />
      <div
        className="relative glass-panel rounded-2xl overflow-hidden"
        style={{ width: "min(1100px, 94vw)", height: "min(700px, 92dvh)" }}
      >
        <AvatarStudio
          mode={mode}
          breadcrumb={breadcrumb}
          nickname={nickname}
          avatar={avatar}
          onAvatarChange={onAvatarChange}
          error={error}
          primaryBusy={primaryBusy}
          primaryDisabled={primaryDisabled}
          primaryIcon={primaryIcon}
          onPrimary={onPrimary}
        />
      </div>
    </div>
  );
}
