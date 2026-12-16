import { useRef } from "react";

const LENGTH = 4;

export default function CodeBoxInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = value.padEnd(LENGTH, " ").slice(0, LENGTH).split("");

  const setChar = (i: number, char: string) => {
    const next = chars.slice();
    next[i] = char;
    onChange(next.join("").replace(/ /g, ""));
  };

  const handleChange = (i: number, raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) {
      setChar(i, " ");
      return;
    }
    if (clean.length > 1) {
      // pasted a full code
      const next = value.split("");
      for (let k = 0; k < clean.length && i + k < LENGTH; k++) next[i + k] = clean[k];
      onChange(next.join("").slice(0, LENGTH));
      const lastIdx = Math.min(i + clean.length, LENGTH - 1);
      refs.current[lastIdx]?.focus();
      return;
    }
    setChar(i, clean);
    if (i < LENGTH - 1) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !chars[i].trim() && i > 0) {
      refs.current[i - 1]?.focus();
      setChar(i - 1, " ");
    }
  };

  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: LENGTH }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={chars[i].trim()}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          maxLength={LENGTH}
          inputMode="text"
          autoCapitalize="characters"
          className="w-14 h-16 text-center text-2xl font-extrabold tracking-widest rounded-xl bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] text-white uppercase"
        />
      ))}
    </div>
  );
}
