import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Zap, Check, X, ThumbsUp, ThumbsDown, HelpCircle } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";
import { shuffleForPlayer } from "../systems/rng";
import { useDragDrop } from "../hooks/useDragDrop";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS, type TFItem, type OddItem } from "../data/knowledgeRush";
import type { RushAnswer } from "../types";
import MissionShell from "./MissionShell";
import MissionIntro from "./MissionIntro";

const ROUND_SECONDS = 75;
const BIN_LABELS: Record<"career" | "society" | "culture", string> = { career: "อาชีพ", society: "สังคม", culture: "วัฒนธรรม" };

type Step = { kind: "tf"; id: string } | { kind: "sort" } | { kind: "posneg" } | { kind: "odd"; id: string };

function byId<T extends { id: string }>(items: readonly T[], id: string): T {
  return items.find((i) => i.id === id)!;
}

export default function KnowledgeRush() {
  const runContent = useGameStore((s) => s.runContent);
  const completed = useGameStore((s) => s.missions.rush.completed);
  const score = useGameStore((s) => s.missions.rush.score);
  const sessionId = useGameStore((s) => s.sessionId);
  const confirmRush = useGameStore((s) => s.confirmRush);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const startMissionTimer = useGameStore((s) => s.startMissionTimer);
  const pauseMissionTimer = useGameStore((s) => s.pauseMissionTimer);
  const muted = useGameStore((s) => s.muted);

  const [introDone, setIntroDone] = useState(completed);
  const [showResult, setShowResult] = useState(completed);
  const rush = runContent?.rush;
  const shuffleKey = sessionId ?? String(runContent?.seed ?? "solo");

  const steps = useMemo<Step[]>(() => {
    if (!rush) return [];
    const tfOrder = shuffleForPlayer(rush.tfIds, shuffleKey, "rush-tf-order");
    const oddOrder = shuffleForPlayer(rush.oddIds, shuffleKey, "rush-odd-order");
    return [
      ...tfOrder.map((id): Step => ({ kind: "tf", id })),
      { kind: "sort" },
      { kind: "posneg" },
      ...oddOrder.map((id): Step => ({ kind: "odd", id })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rush?.tfIds.join(","), rush?.oddIds.join(",")]);

  const sortOrder = useMemo(() => (rush ? shuffleForPlayer(rush.sortCardIds, shuffleKey, "rush-sort-order") : []), [rush, shuffleKey]);
  const posnegOrder = useMemo(() => (rush ? shuffleForPlayer(rush.posnegCardIds, shuffleKey, "rush-posneg-order") : []), [rush, shuffleKey]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [answer, setAnswer] = useState<RushAnswer>(() => ({ tf: {}, sortBins: {}, posnegBins: {}, oddChoice: {} }));
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const [sortPool, setSortPool] = useState<string[]>(sortOrder);
  const [posnegPool, setPosnegPool] = useState<string[]>(posnegOrder);
  const finishedRef = useRef(false);
  const answerRef = useRef(answer);
  answerRef.current = answer;

  useEffect(() => setSortPool(sortOrder), [sortOrder]);
  useEffect(() => setPosnegPool(posnegOrder), [posnegOrder]);

  const finish = (finalAnswer: RushAnswer) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playSfx("complete", muted);
    pauseMissionTimer("rush");
    void confirmRush(finalAnswer, ROUND_SECONDS - timeLeft);
    setShowResult(true);
  };

  // 75s countdown — unanswered items score 0 once it hits zero.
  useEffect(() => {
    if (!introDone || showResult) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          finish(answerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone, showResult]);

  const doFlash = (ok: boolean) => {
    playSfx(ok ? "success" : "fail", muted);
    setFlash(ok ? "ok" : "bad");
    setTimeout(() => setFlash(null), 600);
  };

  const advance = () => {
    setRoundIdx((i) => {
      const next = i + 1;
      if (next >= steps.length) finish(answerRef.current);
      return next;
    });
  };

  const answerTf = (id: string, value: boolean) => {
    const item = TF_ITEMS.find((i) => i.id === id)!;
    const next = { ...answerRef.current, tf: { ...answerRef.current.tf, [id]: value } };
    setAnswer(next);
    doFlash(value === item.answer);
    setTimeout(advance, 350);
  };

  const answerSort = (cardId: string, bin: "career" | "society" | "culture") => {
    const card = SORT_CARDS.find((c) => c.id === cardId)!;
    const next = { ...answerRef.current, sortBins: { ...answerRef.current.sortBins, [cardId]: bin } };
    setAnswer(next);
    doFlash(card.bin === bin);
    setSortPool((pool) => pool.filter((id) => id !== cardId));
  };

  const answerPosneg = (cardId: string, bin: "pos" | "neg") => {
    const card = POSNEG_CARDS.find((c) => c.id === cardId)!;
    const next = { ...answerRef.current, posnegBins: { ...answerRef.current.posnegBins, [cardId]: bin } };
    setAnswer(next);
    doFlash(card.bin === bin);
    setPosnegPool((pool) => pool.filter((id) => id !== cardId));
  };

  const answerOdd = (id: string, originalIndex: number) => {
    const item = ODD_ITEMS.find((i) => i.id === id)!;
    const next = { ...answerRef.current, oddChoice: { ...answerRef.current.oddChoice, [id]: originalIndex } };
    setAnswer(next);
    doFlash(originalIndex === item.oddIndex);
    setTimeout(advance, 500);
  };

  if (!runContent || !rush) return null;

  if (!introDone) {
    return (
      <MissionIntro
        missionId="rush"
        icon={Zap}
        title="ทบทวนความรู้จากการนำเสนอ"
        line="ทบทวนความรู้จากการนำเสนอ 75 วินาที! ปัดซ้าย/ขวาตอบถูก-ผิด ลากการ์ดลงช่อง และแตะข้อที่ไม่เข้าพวก ให้ครบ 8 ข้อก่อนเวลาหมด"
        onDone={() => {
          startMissionTimer();
          setIntroDone(true);
        }}
      />
    );
  }

  if (showResult) {
    const reviewList = [
      ...rush.tfIds.map((id) => {
        const item = byId(TF_ITEMS, id);
        return { id, ok: answer.tf[id] === item.answer, explain: item.explain, reportRef: item.reportRef, text: item.statement };
      }),
      ...rush.sortCardIds.map((id) => {
        const card = byId(SORT_CARDS, id);
        return { id, ok: answer.sortBins[id] === card.bin, explain: `หมวดที่ถูกต้อง: ${BIN_LABELS[card.bin]}`, reportRef: card.reportRef, text: card.text };
      }),
      ...rush.posnegCardIds.map((id) => {
        const card = byId(POSNEG_CARDS, id);
        return { id, ok: answer.posnegBins[id] === card.bin, explain: `หมวดที่ถูกต้อง: ${card.bin === "pos" ? "ผลดี" : "ผลกระทบ"}`, reportRef: card.reportRef, text: card.text };
      }),
      ...rush.oddIds.map((id) => {
        const item = byId(ODD_ITEMS, id);
        return { id, ok: answer.oddChoice[id] === item.oddIndex, explain: item.explain, reportRef: item.reportRef, text: item.prompt };
      }),
    ];

    return (
      <MissionShell title="ทบทวนความรู้จากการนำเสนอ" subtitle="สรุปผลภารกิจ Knowledge Rush">
        <div className="flex flex-col items-center gap-3 py-6 px-4">
          <Zap size={48} className="text-[#F5C76B]" />
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.rush}
          </p>
          <div className="w-full max-w-md flex flex-col gap-2 mt-2">
            {reviewList.map((r) => (
              <div key={r.id} className={`glass-panel rounded-lg p-3 border ${r.ok ? "border-emerald-400/40" : "border-red-400/40"}`}>
                <div className="flex items-start gap-2">
                  {r.ok ? <Check size={14} className="text-emerald-400 mt-0.5 shrink-0" /> : <X size={14} className="text-red-400 mt-0.5 shrink-0" />}
                  <p className="text-xs text-white/80 leading-relaxed">{r.text}</p>
                </div>
                <p className="text-xs text-white/60 mt-1 ml-5">{r.explain}</p>
                <p className="text-[10px] text-white/35 mt-1 ml-5">📘 หัวข้อ {r.reportRef}</p>
              </div>
            ))}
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

  const step = steps[roundIdx];
  const progressLabel = `ข้อ ${Math.min(roundIdx + 1, steps.length)}/${steps.length}`;

  return (
    <MissionShell title="ทบทวนความรู้จากการนำเสนอ" subtitle={progressLabel}>
      <div className="px-4 sm:px-6 pb-4 flex flex-col gap-4 flex-1">
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden shrink-0">
          <div
            className={`h-full rounded-full transition-all duration-1000 linear ${timeLeft <= 15 ? "bg-red-400" : "bg-[#39C6D8]"}`}
            style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
          />
        </div>
        <p className="text-center text-xs text-white/50 -mt-2">เหลือเวลา {timeLeft} วินาที</p>

        {flash && (
          <div
            className={`fixed inset-0 z-10 pointer-events-none transition-opacity duration-300 ${
              flash === "ok" ? "bg-emerald-400/15" : "bg-red-400/15"
            }`}
          />
        )}

        {step?.kind === "tf" && <TfRound key={step.id} item={byId(TF_ITEMS, step.id)} onAnswer={(v) => answerTf(step.id, v)} />}
        {step?.kind === "sort" && (
          <SortRound
            pool={sortPool}
            onAnswer={answerSort}
            onDone={advance}
            prevAnswers={answer.sortBins}
            cardIds={rush.sortCardIds}
          />
        )}
        {step?.kind === "posneg" && (
          <PosNegRound
            pool={posnegPool}
            onAnswer={answerPosneg}
            onDone={advance}
            prevAnswers={answer.posnegBins}
            cardIds={rush.posnegCardIds}
          />
        )}
        {step?.kind === "odd" && (
          <OddRound key={step.id} item={byId(ODD_ITEMS, step.id)} shuffleKey={shuffleKey} onAnswer={(idx) => answerOdd(step.id, idx)} />
        )}
      </div>
    </MissionShell>
  );
}

function TfRound({ item, onAnswer }: { item: TFItem; onAnswer: (value: boolean) => void }) {
  const [dragX, setDragX] = useState(0);
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const answeredRef = useRef(false);

  useEffect(() => {
    answeredRef.current = false;
    setDragX(0);
    const onKey = (e: KeyboardEvent) => {
      if (answeredRef.current) return;
      if (e.key === "ArrowRight") {
        answeredRef.current = true;
        onAnswer(true);
      } else if (e.key === "ArrowLeft") {
        answeredRef.current = true;
        onAnswer(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    startXRef.current = e.clientX;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    setDragX(e.clientX - startXRef.current);
  };
  const endDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (answeredRef.current) return;
    if (Math.abs(dragX) > 90) {
      answeredRef.current = true;
      onAnswer(dragX > 0);
    } else {
      setDragX(0);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 select-none">
      <div className="flex items-center gap-4 text-xs text-white/40">
        <span className="flex items-center gap-1">
          <X size={14} className="text-red-400" /> ปัดซ้าย/← = ผิด
        </span>
        <span className="flex items-center gap-1">
          ปัดขวา/→ = ถูก <Check size={14} className="text-emerald-400" />
        </span>
      </div>
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="w-full max-w-sm min-h-[220px] glass-panel rounded-2xl p-6 flex items-center justify-center text-center cursor-grab active:cursor-grabbing touch-none"
        style={{
          transform: `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
          borderColor: dragX > 40 ? "#91D9C1" : dragX < -40 ? "#F08080" : undefined,
          transition: draggingRef.current ? "none" : "transform 0.2s",
        }}
      >
        <p className="text-base leading-relaxed">{item.statement}</p>
      </div>
      <div className="flex gap-4">
        <button
          onClick={() => {
            if (!answeredRef.current) {
              answeredRef.current = true;
              onAnswer(false);
            }
          }}
          className="w-16 h-16 rounded-full bg-red-500/20 hover:bg-red-500/30 flex items-center justify-center active:scale-95 transition"
          aria-label="ผิด"
        >
          <X size={28} className="text-red-400" />
        </button>
        <button
          onClick={() => {
            if (!answeredRef.current) {
              answeredRef.current = true;
              onAnswer(true);
            }
          }}
          className="w-16 h-16 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 flex items-center justify-center active:scale-95 transition"
          aria-label="ถูก"
        >
          <Check size={28} className="text-emerald-400" />
        </button>
      </div>
    </div>
  );
}

function SortRound({
  pool,
  cardIds,
  prevAnswers,
  onAnswer,
  onDone,
}: {
  pool: string[];
  cardIds: string[];
  prevAnswers: Record<string, "career" | "society" | "culture" | null>;
  onAnswer: (cardId: string, bin: "career" | "society" | "culture") => void;
  onDone: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const muted = useGameStore((s) => s.muted);
  const { draggingId, hoverZoneId, ghostRef, startDrag } = useDragDrop({
    onDrop: (cardId, zoneEl) => {
      const bin = zoneEl.dataset.dropzone as "career" | "society" | "culture" | undefined;
      if (bin) onAnswer(cardId, bin);
    },
    onTap: (cardId) => setSelected((prev) => (prev === cardId ? null : cardId)),
  });
  const bins = ["career", "society", "culture"] as const;

  return (
    <div className="flex-1 flex flex-col gap-4">
      <p className="text-center text-sm text-white/70">ลากการ์ด (หรือแตะเลือกแล้วแตะหมวด) ไปยังหมวดที่ถูกต้อง</p>
      <div className="grid grid-cols-3 gap-2">
        {bins.map((bin) => (
          <div
            key={bin}
            data-dropzone={bin}
            onClick={() => selected && onAnswer(selected, bin)}
            className={`rounded-xl border-2 border-dashed p-3 min-h-[90px] flex items-center justify-center text-center text-sm font-semibold transition ${
              hoverZoneId === bin || (selected && true) ? "border-[#39C6D8] bg-[#39C6D8]/10" : "border-white/20 bg-white/[0.03]"
            }`}
          >
            {BIN_LABELS[bin]}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {pool.map((id) => {
          const card = SORT_CARDS.find((c) => c.id === id)!;
          return (
            <div
              key={id}
              onPointerDown={(e) => startDrag(e, id)}
              className={`px-3 py-2.5 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] text-xs text-center max-w-[150px] cursor-grab active:cursor-grabbing touch-none ${
                selected === id ? "ring-2 ring-white" : ""
              }`}
              style={draggingId === id ? { opacity: 0.3 } : undefined}
            >
              {card.text}
            </div>
          );
        })}
        {pool.length === 0 && <p className="text-white/40 text-sm py-4">จัดครบแล้ว!</p>}
      </div>
      {pool.length === 0 && cardIds.every((id) => prevAnswers[id] !== undefined) && (
        <button
          onClick={() => {
            playSfx("click", muted);
            onDone();
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold active:scale-[0.98] transition"
        >
          ถัดไป
        </button>
      )}
      {draggingId &&
        createPortal(
          <div
            ref={ghostRef}
            className="fixed top-0 left-0 pointer-events-none px-3 py-2.5 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] text-xs text-center max-w-[150px] shadow-2xl z-50"
          >
            {SORT_CARDS.find((c) => c.id === draggingId)?.text}
          </div>,
          document.body
        )}
    </div>
  );
}

function PosNegRound({
  pool,
  cardIds,
  prevAnswers,
  onAnswer,
  onDone,
}: {
  pool: string[];
  cardIds: string[];
  prevAnswers: Record<string, "pos" | "neg" | null>;
  onAnswer: (cardId: string, bin: "pos" | "neg") => void;
  onDone: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const muted = useGameStore((s) => s.muted);
  const { draggingId, hoverZoneId, ghostRef, startDrag } = useDragDrop({
    onDrop: (cardId, zoneEl) => {
      const bin = zoneEl.dataset.dropzone as "pos" | "neg" | undefined;
      if (bin) onAnswer(cardId, bin);
    },
    onTap: (cardId) => setSelected((prev) => (prev === cardId ? null : cardId)),
  });

  return (
    <div className="flex-1 flex flex-col gap-4">
      <p className="text-center text-sm text-white/70">ลากการ์ด (หรือแตะเลือกแล้วแตะหมวด) ไปยังผลดีหรือผลกระทบ</p>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["pos", "ผลดี", ThumbsUp],
            ["neg", "ผลกระทบ", ThumbsDown],
          ] as const
        ).map(([bin, label, Icon]) => (
          <div
            key={bin}
            data-dropzone={bin}
            onClick={() => selected && onAnswer(selected, bin)}
            className={`rounded-xl border-2 border-dashed p-3 min-h-[90px] flex flex-col items-center justify-center gap-1 text-sm font-semibold transition ${
              hoverZoneId === bin ? "border-[#39C6D8] bg-[#39C6D8]/10" : "border-white/20 bg-white/[0.03]"
            }`}
          >
            <Icon size={18} className={bin === "pos" ? "text-emerald-400" : "text-red-400"} />
            {label}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {pool.map((id) => {
          const card = POSNEG_CARDS.find((c) => c.id === id)!;
          return (
            <div
              key={id}
              onPointerDown={(e) => startDrag(e, id)}
              className={`px-3 py-2.5 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] text-xs text-center max-w-[150px] cursor-grab active:cursor-grabbing touch-none ${
                selected === id ? "ring-2 ring-white" : ""
              }`}
              style={draggingId === id ? { opacity: 0.3 } : undefined}
            >
              {card.text}
            </div>
          );
        })}
        {pool.length === 0 && <p className="text-white/40 text-sm py-4">จัดครบแล้ว!</p>}
      </div>
      {pool.length === 0 && cardIds.every((id) => prevAnswers[id] !== undefined) && (
        <button
          onClick={() => {
            playSfx("click", muted);
            onDone();
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold active:scale-[0.98] transition"
        >
          ถัดไป
        </button>
      )}
      {draggingId &&
        createPortal(
          <div
            ref={ghostRef}
            className="fixed top-0 left-0 pointer-events-none px-3 py-2.5 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] text-xs text-center max-w-[150px] shadow-2xl z-50"
          >
            {POSNEG_CARDS.find((c) => c.id === draggingId)?.text}
          </div>,
          document.body
        )}
    </div>
  );
}

function OddRound({ item, shuffleKey, onAnswer }: { item: OddItem; shuffleKey: string; onAnswer: (originalIndex: number) => void }) {
  const options = useMemo(
    () => shuffleForPlayer(item.options.map((text, i) => ({ text, i })), shuffleKey, `odd-opts-${item.id}`),
    [item, shuffleKey]
  );
  const answeredRef = useRef(false);

  useEffect(() => {
    answeredRef.current = false;
  }, [item.id]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4">
      <p className="flex items-center gap-2 text-sm text-white/60">
        <HelpCircle size={16} /> แตะข้อที่ไม่เข้าพวก
      </p>
      <p className="text-base text-center font-semibold max-w-sm">{item.prompt}</p>
      <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
        {options.map(({ text, i }) => (
          <button
            key={i}
            onClick={() => {
              if (answeredRef.current) return;
              answeredRef.current = true;
              onAnswer(i);
            }}
            className="rounded-xl p-4 min-h-[90px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 text-sm text-center flex items-center justify-center transition active:scale-95"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
