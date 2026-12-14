import { Keyboard, MousePointer2, ZoomIn, Hand, Target, ArrowRight } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { playSfx } from "../../utils/audio";

const STEPS = [
  {
    icon: Keyboard,
    title: "การเคลื่อนที่",
    desc: "ใช้ปุ่ม WASD หรือลูกศร บนคอมพิวเตอร์ หรือจอยสติ๊กเสมือนที่มุมซ้ายล่างบนมือถือ เพื่อเดินสำรวจเมือง",
  },
  {
    icon: MousePointer2,
    title: "หมุนกล้อง",
    desc: "ลากเมาส์ค้างไว้บนคอมพิวเตอร์ หรือลากนิ้วบนหน้าจอมือถือ เพื่อหมุนมุมกล้องรอบเมือง",
  },
  {
    icon: ZoomIn,
    title: "ซูมเข้า-ออก",
    desc: "หมุนลูกกลิ้งเมาส์ หรือบีบนิ้วสองนิ้วบนมือถือ (pinch) เพื่อซูมกล้องเข้าออก",
  },
  {
    icon: Hand,
    title: "โต้ตอบกับสิ่งก่อสร้าง",
    desc: "เมื่อเดินเข้าใกล้จุดภารกิจ กด E หรือ Space บนคอมพิวเตอร์ หรือแตะปุ่มโต้ตอบที่มุมขวาล่างบนมือถือ",
  },
  {
    icon: Target,
    title: "ภารกิจทั้ง 4",
    desc: "สำรวจเมืองเพื่อพบภารกิจทั้ง 4 จุด แต่ละภารกิจมีวิธีเล่นต่างกัน ทำคะแนนให้ได้มากที่สุดจาก 500 คะแนน!",
  },
];

export default function TutorialScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const markTutorialSeen = useGameStore((s) => s.markTutorialSeen);
  const nickname = useGameStore((s) => s.nickname);
  const muted = useGameStore((s) => s.muted);

  const handleContinue = () => {
    playSfx("click", muted);
    markTutorialSeen();
    if (nickname.trim()) {
      setScreen("game");
    } else {
      setScreen("landing");
    }
  };

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#101B35] to-[#1a2a4f] flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
      <h2 className="text-2xl sm:text-3xl font-bold mb-1 text-shadow">วิธีเล่นเกม</h2>
      <p className="text-white/50 text-sm mb-6">How to Play</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full mb-6">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <div
              key={i}
              className="glass-panel rounded-xl p-4 flex gap-3 items-start animate-popIn"
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <div className="w-10 h-10 shrink-0 rounded-lg bg-gradient-to-br from-[#39C6D8]/30 to-[#8875E8]/30 flex items-center justify-center">
                <Icon size={20} className="text-[#39C6D8]" />
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-0.5">{step.title}</h3>
                <p className="text-xs text-white/70 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleContinue}
          className="px-8 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition text-sm font-medium"
        >
          ข้าม
        </button>
        <button
          onClick={handleContinue}
          className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition"
        >
          เริ่มสำรวจเมือง <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
