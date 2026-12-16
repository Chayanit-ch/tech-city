import { useGameStore } from "../../store/gameStore";

export default function ToastBanner() {
  const message = useGameStore((s) => s.toastMessage);
  if (!message) return null;
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[80] animate-popIn">
      <div className="glass-panel rounded-full px-5 py-2.5 text-sm font-medium shadow-lg">{message}</div>
    </div>
  );
}
