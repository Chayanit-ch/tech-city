import { useState } from "react";
import {
  ALL_MUSIC_TRACKS,
  ALL_SFX_KINDS,
  playMusic,
  playSfx,
  resumeAudio,
  stopMusic,
  type MusicTrackId,
  type SfxKind,
} from "../utils/audio";

/**
 * Manual debug page for the procedural audio system — not linked from the
 * app's normal navigation. Visit /audio-test directly to play every music
 * track and every SFX kind once each and confirm they load and sound right.
 */
export default function AudioTestPage() {
  const [playing, setPlaying] = useState<MusicTrackId | null>(null);
  const [lastSfx, setLastSfx] = useState<string | null>(null);

  const handlePlayMusic = (id: MusicTrackId) => {
    resumeAudio();
    playMusic(id, false);
    setPlaying(id);
  };

  const handleStop = () => {
    stopMusic();
    setPlaying(null);
  };

  const handleSfx = (kind: SfxKind, variant?: number) => {
    resumeAudio();
    playSfx(kind, false, variant);
    setLastSfx(variant !== undefined ? `${kind} (variant ${variant})` : kind);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#0b1226] text-white p-6 flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold">🔊 Audio Debug Page</h1>
        <p className="text-sm text-white/50">Click each button once to hear it. Not part of the normal app flow.</p>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-white/70 mb-2">Music tracks (crossfade 0.8s between them)</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_MUSIC_TRACKS.map((id) => (
            <button
              key={id}
              onClick={() => handlePlayMusic(id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                playing === id ? "bg-[#39C6D8] text-[#101B35]" : "bg-white/10 hover:bg-white/20"
              }`}
            >
              {id}
            </button>
          ))}
          <button onClick={handleStop} className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500/20 hover:bg-red-500/30">
            stop
          </button>
        </div>
        <p className="text-xs text-white/40 mt-2">Now playing: {playing ?? "(none)"}</p>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-white/70 mb-2">Countdown stinger (3-2-1-GO)</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              resumeAudio();
              [3, 2, 1].forEach((n, i) => window.setTimeout(() => playSfx("countdownTick", false, n), i * 700));
              window.setTimeout(() => playSfx("countdownGo", false), 3 * 700);
              setLastSfx("countdown 3-2-1-GO");
            }}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20"
          >
            play 3-2-1-GO
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-white/70 mb-2">SFX kinds</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_SFX_KINDS.map((kind) => (
            <button
              key={kind}
              onClick={() => handleSfx(kind, kind === "pop" ? Math.floor(Math.random() * 8) : undefined)}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20"
            >
              {kind}
            </button>
          ))}
        </div>
        <p className="text-xs text-white/40 mt-2">Last played: {lastSfx ?? "(none)"}</p>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-white/70 mb-2">Pop pitch variants (should rise with the index)</h2>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 8 }, (_, i) => (
            <button
              key={i}
              onClick={() => handleSfx("pop", i)}
              className="w-10 h-10 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20"
            >
              {i}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
