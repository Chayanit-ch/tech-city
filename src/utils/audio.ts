import * as Tone from "tone";

// ---------------------------------------------------------------------------
// All music and sound effects are synthesized procedurally with Tone.js — no
// bundled audio assets, so there's nothing to license. Two master buses:
// musicBus (background tracks) and sfxBus (one-shot effects). SFX duck the
// music bus briefly so hits read clearly over the loop underneath them.
// ---------------------------------------------------------------------------

const MUSIC_VOLUME = 0.35;
const SFX_VOLUME = 0.8;
const DUCK_DB = -6;
const DUCK_MS = 300;
const CROSSFADE_SEC = 0.8;

let musicBus: Tone.Gain | null = null;
let sfxBus: Tone.Gain | null = null;
let musicTargetGain = 0;
let duckRestoreTimer: number | undefined;
let startedOnce = false;

function ensureBuses() {
  if (musicBus && sfxBus) return;
  musicBus = new Tone.Gain(0).toDestination();
  sfxBus = new Tone.Gain(SFX_VOLUME).toDestination();
}

/** Must be called from a user gesture before anything can play (browser autoplay policy). */
export function resumeAudio() {
  ensureBuses();
  if (startedOnce) return;
  startedOnce = true;
  Tone.start().catch(() => {
    /* ignored — a later gesture will retry via the next resumeAudio() call */
  });
}

function duckMusicBus() {
  if (!musicBus) return;
  const duckedGain = musicTargetGain * Math.pow(10, DUCK_DB / 20);
  musicBus.gain.rampTo(duckedGain, 0.04);
  window.clearTimeout(duckRestoreTimer);
  duckRestoreTimer = window.setTimeout(() => {
    musicBus?.gain.rampTo(musicTargetGain, 0.18);
  }, DUCK_MS);
}

// ---------------------------------------------------------------------------
// Music: looped procedural tracks on a shared Transport, crossfaded via a
// per-track gain node. Note durations are computed from each track's own BPM
// in plain seconds (not Transport-relative note values), so a track's tempo
// never depends on Tone.Transport.bpm — safe to crossfade between tracks at
// different tempos without one briefly inheriting the other's speed.
// ---------------------------------------------------------------------------

export type MusicTrackId = "menu" | "city" | "mission" | "result";
export const ALL_MUSIC_TRACKS: MusicTrackId[] = ["menu", "city", "mission", "result"];

interface Chord {
  bass: string;
  arp: string[];
}

interface TrackSpec {
  bpm: number;
  chords: Chord[];
  kick: boolean;
  hat: "none" | "soft" | "sixteenth";
  arp: "pluck" | "square";
  bass: "sine" | "sawtooth";
  riserEveryBars?: number;
}

const MENU_SPEC: TrackSpec = {
  bpm: 120,
  chords: [
    { bass: "C2", arp: ["C4", "E4", "G4", "E4"] },
    { bass: "G1", arp: ["G3", "B3", "D4", "B3"] },
    { bass: "A1", arp: ["A3", "C4", "E4", "C4"] },
    { bass: "F1", arp: ["F3", "A3", "C4", "A3"] },
  ],
  kick: true,
  hat: "soft",
  arp: "pluck",
  bass: "sine",
};

const CITY_SPEC: TrackSpec = {
  bpm: 110,
  chords: [
    { bass: "A1", arp: ["A3", "C4", "E4", "C4"] },
    { bass: "F1", arp: ["F3", "A3", "C4", "A3"] },
    { bass: "C2", arp: ["C4", "E4", "G4", "E4"] },
    { bass: "G1", arp: ["G3", "B3", "D4", "B3"] },
  ],
  kick: false,
  hat: "soft",
  arp: "pluck",
  bass: "sine",
};

const MISSION_SPEC: TrackSpec = {
  bpm: 130,
  chords: [
    { bass: "A1", arp: ["A3", "C4", "E4", "C4"] },
    { bass: "A1", arp: ["A3", "C4", "E4", "C4"] },
    { bass: "D2", arp: ["D4", "F4", "A4", "F4"] },
    { bass: "E1", arp: ["E3", "G3", "B3", "G3"] },
  ],
  kick: true,
  hat: "sixteenth",
  arp: "square",
  bass: "sawtooth",
  riserEveryBars: 4,
};

const RESULT_CALM_SPEC: TrackSpec = {
  bpm: 76,
  chords: [
    { bass: "C2", arp: ["C4", "G4"] },
    { bass: "F1", arp: ["F3", "A4"] },
  ],
  kick: false,
  hat: "none",
  arp: "pluck",
  bass: "sine",
};

interface TrackHandle {
  dispose: () => void;
}

function secPerBeat(bpm: number) {
  return 60 / bpm;
}

function playNoiseRiser(out: Tone.Gain, durationSec: number) {
  const noise = new Tone.Noise("white");
  const filter = new Tone.Filter(300, "bandpass");
  const env = new Tone.Gain(0).connect(out);
  noise.connect(filter);
  filter.connect(env);
  noise.start();
  const now = Tone.now();
  filter.frequency.setValueAtTime(300, now);
  filter.frequency.exponentialRampToValueAtTime(4000, now + durationSec);
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(0.35, now + durationSec * 0.8);
  env.gain.linearRampToValueAtTime(0, now + durationSec);
  window.setTimeout(
    () => {
      noise.stop();
      noise.dispose();
      filter.dispose();
      env.dispose();
    },
    durationSec * 1000 + 100
  );
}

function buildLoopTrack(spec: TrackSpec, out: Tone.Gain): TrackHandle {
  const beat = secPerBeat(spec.bpm);
  const bass = new Tone.Synth({
    oscillator: { type: spec.bass },
    envelope: { attack: 0.01, decay: 0.15, sustain: 0.25, release: 0.25 },
  }).connect(out);
  bass.volume.value = -8;

  const arpSynth: Tone.PluckSynth | Tone.Synth =
    spec.arp === "pluck"
      ? new Tone.PluckSynth({ attackNoise: 1, dampening: 3200, resonance: 0.85 }).connect(out)
      : new Tone.Synth({ oscillator: { type: "square" }, envelope: { attack: 0.005, decay: 0.08, sustain: 0.05, release: 0.05 } }).connect(
          out
        );
  if ("volume" in arpSynth) arpSynth.volume.value = -10;

  const kick = spec.kick ? new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 4 }).connect(out) : null;
  if (kick) kick.volume.value = -4;

  const hat =
    spec.hat !== "none"
      ? new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.02, sustain: 0 } }).connect(out)
      : null;
  if (hat) hat.volume.value = spec.hat === "sixteenth" ? -22 : -28;

  let step = 0;
  let chordIdx = 0;
  let barsPlayed = 0;
  const stepsPerBar = 8;
  const hatDivision = spec.hat === "sixteenth" ? 1 : 2; // play hat every step (16ths) or every other (8ths)

  const loop = new Tone.Loop((time) => {
    const chord = spec.chords[chordIdx % spec.chords.length];
    if (step % stepsPerBar === 0) {
      bass.triggerAttackRelease(chord.bass, beat * 1.8, time);
      if (kick) kick.triggerAttackRelease("C1", beat * 0.3, time);
    }
    if (kick && step % stepsPerBar === 4) {
      kick.triggerAttackRelease("C1", beat * 0.3, time + 0.001);
    }
    if (hat && step % hatDivision === 0) {
      hat.triggerAttackRelease(beat * 0.08, time);
    }
    arpSynth.triggerAttackRelease(chord.arp[step % chord.arp.length], beat * 0.35, time);

    step++;
    if (step % stepsPerBar === 0) {
      chordIdx++;
      if (chordIdx % spec.chords.length === 0) {
        barsPlayed++;
        if (spec.riserEveryBars && barsPlayed % spec.riserEveryBars === 0) {
          playNoiseRiser(out, beat * 2);
        }
      }
    }
  }, beat / 2).start(0);

  return {
    dispose: () => {
      loop.dispose();
      bass.dispose();
      arpSynth.dispose();
      kick?.dispose();
      hat?.dispose();
    },
  };
}

function playFanfareOneShot(out: Tone.Gain) {
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "sawtooth" },
    envelope: { attack: 0.005, decay: 0.15, sustain: 0.2, release: 0.3 },
  }).connect(out);
  synth.volume.value = -6;
  const now = Tone.now();
  const notes = ["C4", "E4", "G4", "C5"];
  notes.forEach((n, i) => synth.triggerAttackRelease(n, 0.25, now + i * 0.15));
  synth.triggerAttackRelease(["C5", "E5", "G5"], 0.6, now + notes.length * 0.15);
  window.setTimeout(() => synth.dispose(), (notes.length * 0.15 + 1) * 1000);
}

function buildTrack(id: MusicTrackId, out: Tone.Gain): TrackHandle {
  if (id === "menu") return buildLoopTrack(MENU_SPEC, out);
  if (id === "city") return buildLoopTrack(CITY_SPEC, out);
  if (id === "mission") return buildLoopTrack(MISSION_SPEC, out);
  // result: a short victory fanfare, then settle into a calm loop
  playFanfareOneShot(out);
  return buildLoopTrack(RESULT_CALM_SPEC, out);
}

interface ActiveTrack {
  id: MusicTrackId;
  trackGain: Tone.Gain;
  dispose: () => void;
}
let active: ActiveTrack | null = null;

function applyMusicMuted(muted: boolean) {
  musicTargetGain = muted ? 0 : MUSIC_VOLUME;
  musicBus?.gain.rampTo(musicTargetGain, 0.2);
}

export function setMusicMuted(muted: boolean) {
  ensureBuses();
  applyMusicMuted(muted);
}

/** Crossfades to the given track over ~0.8s. No-ops if it's already playing. */
export function playMusic(id: MusicTrackId, muted: boolean) {
  ensureBuses();
  applyMusicMuted(muted);
  if (active?.id === id) return;
  resumeAudio();
  Tone.Transport.start();

  const prev = active;
  const trackGain = new Tone.Gain(0).connect(musicBus!);
  const handle = buildTrack(id, trackGain);
  active = { id, trackGain, dispose: handle.dispose };
  trackGain.gain.rampTo(1, CROSSFADE_SEC);

  if (prev) {
    prev.trackGain.gain.rampTo(0, CROSSFADE_SEC);
    window.setTimeout(() => {
      prev.dispose();
      prev.trackGain.dispose();
    }, CROSSFADE_SEC * 1000 + 50);
  }
}

export function stopMusic() {
  if (!active) return;
  const toStop = active;
  active = null;
  toStop.trackGain.gain.rampTo(0, CROSSFADE_SEC);
  window.setTimeout(() => {
    toStop.dispose();
    toStop.trackGain.dispose();
  }, CROSSFADE_SEC * 1000 + 50);
}

// ---------------------------------------------------------------------------
// SFX: small set of persistent (reused) tonal synths for simple blips, plus
// fresh short-lived noise/filter nodes for one-off textured effects.
// ---------------------------------------------------------------------------

export type SfxKind =
  | "click"
  | "build"
  | "success"
  | "fail"
  | "complete"
  | "celebrate"
  | "pop"
  | "shuffle"
  | "pickup"
  | "drop"
  | "rankUp"
  | "countdownTick"
  | "countdownGo";

export const ALL_SFX_KINDS: SfxKind[] = [
  "click",
  "pop",
  "shuffle",
  "pickup",
  "drop",
  "success",
  "fail",
  "build",
  "complete",
  "celebrate",
  "rankUp",
  "countdownTick",
  "countdownGo",
];

const PENTATONIC = ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"];

let sharedSynth: Tone.Synth | null = null;
let sharedPluck: Tone.PluckSynth | null = null;
let sharedMetal: Tone.MetalSynth | null = null;
let sharedMembrane: Tone.MembraneSynth | null = null;

function ensureSfxSynths() {
  ensureBuses();
  if (!sharedSynth) {
    sharedSynth = new Tone.Synth({ oscillator: { type: "triangle" }, envelope: { attack: 0.005, decay: 0.1, sustain: 0.1, release: 0.1 } }).connect(
      sfxBus!
    );
    sharedSynth.volume.value = -6;
  }
  if (!sharedPluck) {
    sharedPluck = new Tone.PluckSynth({ attackNoise: 0.8, dampening: 4000, resonance: 0.7 }).connect(sfxBus!);
    sharedPluck.volume.value = -4;
  }
  if (!sharedMetal) {
    sharedMetal = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.25, release: 0.1 }, harmonicity: 5.1, resonance: 2000 }).connect(
      sfxBus!
    );
    sharedMetal.volume.value = -16;
  }
  if (!sharedMembrane) {
    sharedMembrane = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 3 }).connect(sfxBus!);
    sharedMembrane.volume.value = -4;
  }
}

function freshNoiseBurst(filterFreqFrom: number, filterFreqTo: number, durationSec: number, volumeDb = -10) {
  if (!sfxBus) return;
  const noise = new Tone.Noise("white");
  const filter = new Tone.Filter(filterFreqFrom, "bandpass");
  const gain = new Tone.Gain(Tone.dbToGain(volumeDb)).connect(sfxBus);
  noise.connect(filter);
  filter.connect(gain);
  noise.start();
  const now = Tone.now();
  filter.frequency.setValueAtTime(filterFreqFrom, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(filterFreqTo, 20), now + durationSec);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + durationSec);
  window.setTimeout(
    () => {
      noise.stop();
      noise.dispose();
      filter.dispose();
      gain.dispose();
    },
    durationSec * 1000 + 100
  );
}

function crowdCheer(durationSec = 1.6) {
  // Approximates a crowd cheer with filtered, swelling noise — there's no
  // real "crowd" sample here, just a synthesized stand-in.
  if (!sfxBus) return;
  const noise = new Tone.Noise("pink");
  const filter = new Tone.Filter(600, "bandpass");
  filter.Q.value = 0.6;
  const gain = new Tone.Gain(0).connect(sfxBus);
  noise.connect(filter);
  filter.connect(gain);
  noise.start();
  const now = Tone.now();
  filter.frequency.setValueAtTime(500, now);
  filter.frequency.linearRampToValueAtTime(1800, now + durationSec);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.3, now + durationSec * 0.3);
  gain.gain.linearRampToValueAtTime(0, now + durationSec);
  window.setTimeout(
    () => {
      noise.stop();
      noise.dispose();
      filter.dispose();
      gain.dispose();
    },
    durationSec * 1000 + 100
  );
}

const COUNTDOWN_TICK_FREQS: Record<number, number> = { 3: 440, 2: 554.37, 1: 659.25 };

export function playSfx(kind: SfxKind, muted: boolean, variant = 0) {
  if (muted) return;
  ensureSfxSynths();
  if (!sfxBus) return;
  duckMusicBus();
  const now = Tone.now();

  switch (kind) {
    case "click":
      sharedSynth!.triggerAttackRelease(880, 0.08, now);
      break;

    case "pop": {
      const note = PENTATONIC[Math.abs(variant) % PENTATONIC.length];
      sharedPluck!.triggerAttackRelease(note, 0.2, now);
      break;
    }

    case "shuffle": {
      for (let i = 0; i < 6; i++) {
        const note = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
        sharedPluck!.triggerAttackRelease(note, 0.06, now + i * 0.06);
      }
      sharedMetal!.triggerAttackRelease("C6", 0.3, now + 6 * 0.06 + 0.02);
      break;
    }

    case "pickup":
      freshNoiseBurst(1200, 2200, 0.12, -16);
      break;

    case "drop":
      freshNoiseBurst(2200, 800, 0.14, -14);
      window.setTimeout(() => sharedMembrane!.triggerAttackRelease("G1", 0.15, Tone.now()), 70);
      break;

    case "success":
      sharedSynth!.triggerAttackRelease(523.25, 0.12, now);
      sharedSynth!.triggerAttackRelease(659.25, 0.12, now + 0.1);
      sharedSynth!.triggerAttackRelease(783.99, 0.2, now + 0.2);
      sharedMetal!.triggerAttackRelease("C6", 0.3, now + 0.22);
      sharedMetal!.triggerAttackRelease("E6", 0.25, now + 0.3);
      break;

    case "fail":
      sharedMembrane!.triggerAttackRelease("A1", 0.3, now);
      break;

    case "build":
      freshNoiseBurst(800, 1800, 0.15, -14);
      window.setTimeout(() => sharedMembrane!.triggerAttackRelease("C2", 0.2, Tone.now()), 100);
      window.setTimeout(() => sharedMetal!.triggerAttackRelease("G6", 0.3, Tone.now()), 180);
      break;

    case "complete": {
      const notes: [string, number][] = [
        ["C5", 0],
        ["E5", 0.15],
        ["G5", 0.3],
        ["C6", 0.45],
      ];
      notes.forEach(([n, t]) => sharedSynth!.triggerAttackRelease(n, 0.2, now + t));
      window.setTimeout(() => {
        const poly = new Tone.PolySynth(Tone.Synth, { envelope: { attack: 0.01, release: 0.8 } }).connect(sfxBus!);
        poly.volume.value = -8;
        poly.triggerAttackRelease(["C5", "E5", "G5"], 1.2, Tone.now());
        window.setTimeout(() => poly.dispose(), 2200);
      }, 650);
      break;
    }

    case "celebrate": {
      const poly = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "sawtooth" }, envelope: { attack: 0.005, release: 0.4 } }).connect(sfxBus!);
      poly.volume.value = -6;
      poly.triggerAttackRelease(["C4", "E4", "G4"], 0.3, now);
      poly.triggerAttackRelease(["F4", "A4", "C5"], 0.3, now + 0.3);
      poly.triggerAttackRelease(["G4", "C5", "E5"], 0.5, now + 0.6);
      window.setTimeout(() => poly.dispose(), 2000);
      crowdCheer(1.6);
      break;
    }

    case "rankUp":
      freshNoiseBurst(1500, 3000, 0.18, -16);
      window.setTimeout(() => sharedMetal!.triggerAttackRelease("E6", 0.3, Tone.now()), 120);
      break;

    case "countdownTick": {
      const freq = COUNTDOWN_TICK_FREQS[variant] ?? 440;
      sharedSynth!.triggerAttackRelease(freq, 0.15, now);
      break;
    }

    case "countdownGo":
      sharedMembrane!.triggerAttackRelease("C1", 0.4, now);
      sharedSynth!.triggerAttackRelease(880, 0.4, now);
      freshNoiseBurst(2000, 400, 0.3, -10);
      break;
  }
}

// ---------------------------------------------------------------------------
// Pause everything while the tab is hidden; resume (if a track was playing)
// when it becomes visible again.
// ---------------------------------------------------------------------------

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    try {
      if (document.hidden) {
        Tone.Transport.pause();
      } else if (startedOnce) {
        void Tone.getContext().resume();
        if (active) Tone.Transport.start();
      }
    } catch {
      // best-effort — audio glitches here shouldn't break the app
    }
  });
}
