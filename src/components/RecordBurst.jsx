import { useMemo } from "react";
import { calm } from "../lib/motion";

/** Chalk off the hands: shown for a moment when a ticked set beats every one before it. */
export function RecordBurst({ name, text }) {
  const dust = useMemo(() => (calm() ? [] : Array.from({ length: 34 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const far = 70 + Math.random() * 190;
    return { "--x": `${Math.cos(angle) * far}px`, "--y": `${Math.sin(angle) * far * 0.8 - 30}px`, width: 5 + Math.random() * 22, animationDelay: `${120 + Math.random() * 90}ms` };
  })), []);
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden px-5 lg:left-60" role="status">
      {dust.map((style, i) => <span key={i} className={`chalk absolute aspect-square rounded-full ${["bg-white", "bg-clay", "bg-ink"][i % 3]}`} style={style} aria-hidden />)}
      <div className="slam rounded-card bg-[#b5532f] px-7 py-5 text-center text-white shadow-2xl">
        <p className="title text-3xl">New best</p>
        <p className="num mt-2 text-5xl leading-none">{text}</p>
        <p className="mt-2 font-semibold">{name}</p>
      </div>
    </div>
  );
}
