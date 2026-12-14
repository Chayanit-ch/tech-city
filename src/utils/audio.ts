let ctx: AudioContext | null = null;
let musicNodes: { osc: OscillatorNode[]; gain: GainNode } | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

export function resumeAudio() {
  const c = getCtx();
  if (c && c.state === "suspended") c.resume();
}

type SfxKind = "click" | "build" | "success" | "fail" | "complete" | "celebrate";

export function playSfx(kind: SfxKind, muted: boolean) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;

  const tone = (freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.18) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0, now + start);
    gain.gain.linearRampToValueAtTime(vol, now + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  };

  switch (kind) {
    case "click":
      tone(880, 0, 0.08, "triangle", 0.12);
      break;
    case "build":
      tone(220, 0, 0.12, "sawtooth", 0.1);
      tone(440, 0.08, 0.15, "triangle", 0.12);
      break;
    case "success":
      tone(523.25, 0, 0.12);
      tone(659.25, 0.1, 0.12);
      tone(783.99, 0.2, 0.2);
      break;
    case "fail":
      tone(300, 0, 0.15, "sawtooth", 0.1);
      tone(220, 0.1, 0.2, "sawtooth", 0.1);
      break;
    case "complete":
      tone(523.25, 0, 0.1);
      tone(659.25, 0.1, 0.1);
      tone(783.99, 0.2, 0.1);
      tone(1046.5, 0.3, 0.3);
      break;
    case "celebrate":
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.1, 0.25, "triangle", 0.14));
      break;
  }
}

export function startAmbientMusic(muted: boolean) {
  const c = getCtx();
  if (!c || musicNodes) return;
  if (muted) return;

  const master = c.createGain();
  master.gain.value = 0.045;
  master.connect(c.destination);

  const notes = [261.63, 329.63, 392.0, 523.25];
  const oscs: OscillatorNode[] = [];
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = i === 0 ? 0.6 : 0.15;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.02;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.3;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    lfo.start();
    osc.connect(g);
    g.connect(master);
    osc.start();
    oscs.push(osc);
  });

  musicNodes = { osc: oscs, gain: master };
}

export function setMusicMuted(muted: boolean) {
  if (!musicNodes) {
    if (!muted) startAmbientMusic(false);
    return;
  }
  musicNodes.gain.gain.value = muted ? 0 : 0.045;
}

export function stopAmbientMusic() {
  if (!musicNodes) return;
  musicNodes.osc.forEach((o) => {
    try {
      o.stop();
    } catch {
      /* already stopped */
    }
  });
  musicNodes = null;
}
