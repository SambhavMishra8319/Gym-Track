import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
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
  return (
    <section aria-label="Rest timer" className="fixed inset-x-0 z-30 px-3 lg:left-60" style={{ bottom: draft ? "calc(var(--bottom) + 16px)" : "calc(var(--bottom) + 82px)" }}>
      <div className="relative mx-auto h-[72px] max-w-lg overflow-hidden rounded-card bg-ink text-bg shadow-2xl">
        <div className="h-full" role="timer">{face}</div>
        {/* The same words in the other colours, uncovered as the rest runs down, so they stay readable on both halves. */}
        <div className="absolute inset-0 bg-accent text-onaccent" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }} aria-hidden>{face}</div>
        <div className="absolute inset-y-0 right-2 flex items-center gap-1.5">
          <button className="num h-12 w-12 rounded-xl bg-bg text-lg text-ink transition active:scale-90" onClick={() => adjustRest(-15)} aria-label="15 seconds less">−15</button>
          <button className="num h-12 w-12 rounded-xl bg-bg text-lg text-ink transition active:scale-90" onClick={() => adjustRest(15)} aria-label="15 seconds more">+15</button>
          <button className="flex h-12 w-12 items-center justify-center rounded-xl bg-bg text-ink transition active:scale-90" onClick={stopRest} aria-label="Skip rest"><X size={22} /></button>
        </div>
      </div>
    </section>
  );
}
