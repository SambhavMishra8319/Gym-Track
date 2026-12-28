import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown, X } from "lucide-react";
import { useSession } from "../store/SessionProvider";
import { useStore } from "../store/StoreProvider";
import { clock } from "../lib/dates";
import { restStep } from "../lib/rest";
import { buzz, cancelRestAlert, chime, inBackground } from "../native";

/** Counts against the wall clock, so it stays right after the phone has been locked. */
export function RestBar() {
  const { rest, draft, adjustRest, stopRest } = useSession();
  const { settings } = useStore();
  const { pathname } = useLocation();
  const [now, setNow] = useState(Date.now());
  const rang = useRef(0);
  const [big, setBig] = useState(false);
  useEffect(() => { if (!rest) setBig(false); }, [rest]);

  useEffect(() => {
    if (!rest) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [rest]);

  const left = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0;
  useEffect(() => {
    if (!rest) return;
    const { ring, sound, close } = restStep({ left, hidden: inBackground(), rang: rang.current === rest.endsAt });
    if (ring) {
      rang.current = rest.endsAt;
      cancelRestAlert();
      if (sound) {
        if (settings.sound) chime();
        buzz("success");
      }
    }
    if (close) stopRest();
  }, [left, rest, settings.sound, stopRest]);

  if (!rest || (pathname !== "/add" && draft)) return null;
  const pct = Math.max(0, Math.min(1, (rest.endsAt - now) / (rest.total * 1000))) * 100;
  const face = (
    <span className="flex h-full flex-col justify-center pl-4">
      <span className="text-xs font-bold">{left > 0 ? "Rest" : "Rest over"}</span>
      <span className="num text-[42px] leading-[0.95]">{left > 0 ? clock(left) : "Go"}</span>
    </span>
  );
  const next = draft?.exercises.map((ex) => [ex, ex.sets.findIndex((s) => !s.done)]).find(([, i]) => i >= 0);
  if (big) {
    return <RestDial left={left} pct={pct} next={next && `${next[0].name}, set ${next[1] + 1}`} onClose={() => setBig(false)} onAdjust={adjustRest} onSkip={stopRest} />;
  }
  return (
    <section aria-label="Rest timer" className="fixed inset-x-0 z-30 px-3 lg:left-60" style={{ bottom: draft ? "calc(var(--bottom) + 16px)" : "calc(var(--bottom) + 82px)" }}>
      <div className="relative mx-auto h-[72px] max-w-lg overflow-hidden rounded-card bg-ink text-bg shadow-2xl">
        <div className="h-full" role="timer">{face}</div>
        {/* The same words in the other colours, uncovered as the rest runs down, so they stay readable on both halves. */}
        <div className="absolute inset-0 bg-accent text-onaccent" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }} aria-hidden>{face}</div>
        <button className="absolute inset-0 w-full" aria-label="Show the rest timer full screen" onClick={() => setBig(true)} />
        <div className="absolute inset-y-0 right-2 flex items-center gap-1.5">
          <button className="num h-12 w-12 rounded-xl bg-bg text-lg text-ink transition active:scale-90" onClick={() => adjustRest(-15)} aria-label="15 seconds less">−15</button>
          <button className="num h-12 w-12 rounded-xl bg-bg text-lg text-ink transition active:scale-90" onClick={() => adjustRest(15)} aria-label="15 seconds more">+15</button>
          <button className="flex h-12 w-12 items-center justify-center rounded-xl bg-bg text-ink transition active:scale-90" onClick={stopRest} aria-label="Skip rest"><X size={22} /></button>
        </div>
      </div>
    </section>
  );
}

/** Readable from the floor: the rest as a plate that unwinds, and what comes next. */
function RestDial({ left, pct, next, onClose, onAdjust, onSkip }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className="dial" tabIndex={-1} aria-label="Rest timer" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="dial-in mx-auto flex h-full max-w-lg flex-col px-5" style={{ paddingTop: "calc(var(--top) + 12px)", paddingBottom: "calc(var(--bottom) + 20px)" }}>
        <button className="flex h-12 w-12 items-center justify-center self-start" aria-label="Back to workout" onClick={onClose}><ChevronDown size={30} /></button>
        <div className="relative mx-auto my-auto aspect-square w-full max-w-[min(420px,56vh)]">
          <svg viewBox="0 0 400 400" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="200" cy="200" r="180" fill="none" stroke="currentColor" strokeWidth="34" opacity="0.15" />
            <circle cx="200" cy="200" r="180" fill="none" stroke="currentColor" strokeWidth="34" pathLength="100" strokeDasharray={`${pct} 100`} style={{ transition: "stroke-dasharray 0.25s linear" }} />
          </svg>
          <p className="absolute inset-0 flex flex-col items-center justify-center" role="timer">
            <span className="text-lg font-bold">{left > 0 ? "Rest" : "Rest over"}</span>
            <span className="num text-[clamp(96px,31vw,160px)] leading-[0.9]">{left > 0 ? clock(left) : "Go"}</span>
          </p>
        </div>
        {next && <p className="mb-6 text-center"><span className="font-semibold">Next</span><span className="title block text-2xl">{next}</span></p>}
        <div className="grid grid-cols-3 gap-2">
          <button className="btn num min-h-[60px] bg-onaccent text-2xl text-accent" aria-label="15 seconds less" onClick={() => onAdjust(-15)}>−15</button>
          <button className="btn num min-h-[60px] bg-onaccent text-2xl text-accent" aria-label="15 seconds more" onClick={() => onAdjust(15)}>+15</button>
          <button className="btn min-h-[60px] border-2 border-onaccent" aria-label="Skip rest" onClick={onSkip}>Skip</button>
        </div>
      </div>
    </dialog>
  );
}
