import { useMemo, useState } from "react";
import { Landmark, CheckCircle2, AlertTriangle, XCircle, ShieldCheck } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";
import { shuffleForPlayer } from "../systems/rng";
import type { MeterKey } from "../types";
import MissionShell from "./MissionShell";
import MissionIntro from "./MissionIntro";

const METER_LABELS: Record<MeterKey, string> = {
  career: "อาชีพ",
  society: "สังคม",
  culture: "วัฒนธรรม",
  risk: "ความเสี่ยง",
};
const METER_COLORS: Record<MeterKey, string> = {
  career: "#F5C76B",
  society: "#39C6D8",
  culture: "#8875E8",
  risk: "#F08080",
};

export default function FutureDecision() {
  const runContent = useGameStore((s) => s.runContent);
  const completed = useGameStore((s) => s.missions.future.completed);
  const score = useGameStore((s) => s.missions.future.score);
  const answer = useGameStore((s) => s.missions.future.answer);
  const setFuturePlan = useGameStore((s) => s.setFuturePlan);
  const toggleFutureSafeguard = useGameStore((s) => s.toggleFutureSafeguard);
  const confirmFuture = useGameStore((s) => s.confirmFuture);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const startMissionTimer = useGameStore((s) => s.startMissionTimer);
  const pauseMissionTimer = useGameStore((s) => s.pauseMissionTimer);
  const muted = useGameStore((s) => s.muted);

  const [introDone, setIntroDone] = useState(completed);
  const [sceneShown, setSceneShown] = useState(completed);
  const [showResult, setShowResult] = useState(completed);

  const sessionId = useGameStore((s) => s.sessionId);
  const dilemma = runContent?.dilemma;
  const shuffleKey = sessionId ?? String(runContent?.seed ?? "solo");
  // Shuffled per player so a neighbour's screen can't be copied in test mode.
  const plans = useMemo(() => (dilemma ? shuffleForPlayer(dilemma.plans, shuffleKey, "future-plans") : []), [dilemma, shuffleKey]);
  const safeguards = useMemo(
    () => (dilemma ? shuffleForPlayer(dilemma.safeguards, shuffleKey, "future-safeguards") : []),
    [dilemma, shuffleKey]
  );

  const meters = useMemo(() => {
    const base: Record<MeterKey, number> = { career: 50, society: 50, culture: 50, risk: 30 };
    if (!dilemma) return base;
    const plan = dilemma.plans.find((p) => p.id === answer.planId);
    if (plan) {
      (Object.keys(base) as MeterKey[]).forEach((k) => (base[k] += plan.meterDelta[k]));
    }
    for (const sgId of answer.safeguardIds) {
      const sg = dilemma.safeguards.find((s) => s.id === sgId);
      if (sg) (Object.keys(base) as MeterKey[]).forEach((k) => (base[k] += sg.meterDelta[k]));
    }
    (Object.keys(base) as MeterKey[]).forEach((k) => (base[k] = Math.max(0, Math.min(100, base[k]))));
    return base;
  }, [dilemma, answer]);

  if (!dilemma) return null;

  const handleSubmit = () => {
    const plan = dilemma.plans.find((p) => p.id === answer.planId);
    playSfx(plan?.quality === "best" ? "success" : "fail", muted);
    pauseMissionTimer("future");
    confirmFuture();
    setSceneShown(true);
    setTimeout(() => setShowResult(true), 1400);
  };

  if (!introDone) {
    return (
      <MissionIntro
        missionId="future"
        icon={Landmark}
        title="ศูนย์วางแผนอนาคต"
        line="เลือกแผนหลัก 1 แผน และมาตรการเสริม 2 ข้อ จับตาดูมิเตอร์ผลกระทบทั้ง 4 ด้านก่อนตัดสินใจ"
        onDone={() => {
          startMissionTimer();
          setIntroDone(true);
        }}
      />
    );
  }

  if (showResult) {
    const plan = dilemma.plans.find((p) => p.id === answer.planId);
    const quality = plan?.quality ?? "harmful";
    const Icon = quality === "best" ? CheckCircle2 : quality === "partial" ? AlertTriangle : XCircle;
    const color = quality === "best" ? "#91D9C1" : quality === "partial" ? "#F5C76B" : "#F08080";
    return (
      <MissionShell title="ศูนย์วางแผนอนาคต" subtitle="สรุปผลภารกิจตัดสินใจอนาคต">
        <div className="flex flex-col items-center gap-3 py-6 px-4">
          <Icon size={48} style={{ color }} />
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.future}
          </p>
          <div className="glass-panel rounded-xl p-4 max-w-md">
            <p className="text-sm text-white/80 leading-relaxed">{plan?.feedback}</p>
            <p className="text-[10px] text-white/35 mt-2">📘 รายงาน {dilemma.reportRef}</p>
          </div>
          <button
            onClick={() => setActiveMission(null)}
            className="mt-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold hover:brightness-110 active:scale-[0.98] transition"
          >
            กลับสู่เมือง
          </button>
        </div>
      </MissionShell>
    );
  }

  if (sceneShown) {
    return (
      <div className="absolute inset-0 z-30 bg-gradient-to-br from-[#101B35] via-[#1a2a4f] to-[#0b1226] flex flex-col items-center justify-center px-6 text-center">
        <Landmark size={40} className="text-[#91D9C1] mb-4 animate-floatUp" />
        <p className="text-sm text-white/60">กำลังเปลี่ยนแปลงเมือง...</p>
      </div>
    );
  }

  return (
    <MissionShell title="ศูนย์วางแผนอนาคต" subtitle={dilemma.title}>
      <div className="px-4 sm:px-6 pb-4 flex flex-col gap-3">
        <div className="glass-panel rounded-xl p-4">
          <p className="text-sm text-white/80 leading-relaxed">{dilemma.scenario}</p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {(Object.keys(METER_LABELS) as MeterKey[]).map((k) => (
            <div key={k} className="glass-panel rounded-lg p-2 flex flex-col items-center gap-1">
              <span className="text-[10px] text-white/50">{METER_LABELS[k]}</span>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${meters[k]}%`, background: METER_COLORS[k] }}
                />
              </div>
            </div>
          ))}
        </div>

        <p className="text-xs text-white/50 mt-1">เลือกแผนหลัก</p>
        <div className="flex flex-col gap-2">
          {plans.map((plan) => (
            <button
              key={plan.id}
              onClick={() => {
                playSfx("click", muted);
                setFuturePlan(plan.id);
              }}
              className={`text-left rounded-xl p-4 border transition ${
                answer.planId === plan.id
                  ? "border-[#91D9C1] bg-[#91D9C1]/15"
                  : "border-white/15 bg-white/[0.03] hover:bg-white/[0.06]"
              }`}
            >
              <p className="text-sm">{plan.text}</p>
            </button>
          ))}
        </div>

        <p className="text-xs text-white/50 mt-2 flex items-center gap-1">
          <ShieldCheck size={14} /> เลือกมาตรการเสริม (เลือกได้หลายข้อ)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {safeguards.map((sg) => {
            const selected = answer.safeguardIds.includes(sg.id);
            return (
              <button
                key={sg.id}
                onClick={() => {
                  playSfx("click", muted);
                  toggleFutureSafeguard(sg.id);
                }}
                className={`text-left rounded-lg p-3 border transition text-xs ${
                  selected
                    ? "border-[#39C6D8] bg-[#39C6D8]/15"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
              >
                {sg.text}
              </button>
            );
          })}
        </div>

        <button
          onClick={handleSubmit}
          disabled={!answer.planId}
          className="mt-2 w-full py-3.5 rounded-xl bg-gradient-to-r from-[#91D9C1] to-[#39C6D8] text-[#101B35] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันแผนพัฒนา
        </button>
      </div>
    </MissionShell>
  );
}
