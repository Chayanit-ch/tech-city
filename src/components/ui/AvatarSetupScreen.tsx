import { Loader2 } from "lucide-react";
import { AvatarPreview, AvatarOptions } from "./AvatarCustomizer";
import type { Avatar } from "../../types";

interface NicknameField {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  onEnter?: () => void;
}

/**
 * Locked-to-viewport avatar setup screen: the preview never scrolls, only the
 * options column does. Two columns side-by-side on wide screens or landscape
 * phones (sm: OR landscape:), stacked with the preview pinned on top for
 * portrait phones.
 */
export default function AvatarSetupScreen({
  breadcrumb,
  nickname,
  avatar,
  onAvatarChange,
  error,
  primaryLabel,
  primaryBusy,
  primaryDisabled,
  primaryIcon,
  onPrimary,
}: {
  breadcrumb: React.ReactNode;
  nickname: NicknameField;
  avatar: Avatar;
  onAvatarChange: (a: Avatar) => void;
  error?: string | null;
  primaryLabel: string;
  primaryBusy?: boolean;
  primaryDisabled?: boolean;
  primaryIcon?: React.ReactNode;
  onPrimary: () => void;
}) {
  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#0b1226] to-[#141e3d] flex items-stretch sm:items-center landscape:items-center justify-center sm:p-4 landscape:p-4">
      <div className="w-full h-full sm:h-auto landscape:h-auto sm:max-h-[calc(100dvh-32px)] landscape:max-h-[calc(100dvh-32px)] sm:max-w-[1000px] landscape:max-w-[1000px] flex flex-col sm:flex-row landscape:flex-row sm:rounded-2xl landscape:rounded-2xl overflow-hidden glass-panel">
        {/* LEFT: locked 3D preview, never scrolls */}
        <div className="w-full h-[40dvh] shrink-0 sm:h-full landscape:h-full sm:w-[45%] landscape:w-[45%] p-2 sm:p-3 landscape:p-3">
          <AvatarPreview avatar={avatar} onChange={onAvatarChange} className="h-full" />
        </div>

        {/* RIGHT: fixed top (breadcrumb+nickname) / scrolling middle (options) / fixed bottom (primary button) */}
        <div className="flex-1 min-h-0 flex flex-col sm:border-l landscape:border-l border-white/10">
          <div className="shrink-0 p-3 sm:p-4 landscape:p-4 flex flex-col gap-2 border-b border-white/10">
            {breadcrumb}
            <input
              value={nickname.value}
              onChange={(e) => nickname.onChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && nickname.onEnter?.()}
              maxLength={16}
              placeholder={nickname.placeholder}
              className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] placeholder:text-white/30 text-white"
            />
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 landscape:p-4">
            <AvatarOptions avatar={avatar} onChange={onAvatarChange} />
          </div>

          <div
            className="shrink-0 p-3 sm:p-4 landscape:p-4 border-t border-white/10 flex flex-col gap-2"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          >
            {error && <p className="text-red-300 text-xs">{error}</p>}
            <button
              onClick={onPrimary}
              disabled={primaryBusy || primaryDisabled}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
            >
              {primaryBusy ? <Loader2 size={20} className="animate-spin" /> : primaryIcon}
              {primaryLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
