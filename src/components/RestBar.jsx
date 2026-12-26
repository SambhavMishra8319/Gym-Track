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
  return (
    <section aria-label="Rest timer" className="fixed inset-x-0 z-30 px-3 lg:left-60" style={{ bottom: draft ? "calc(var(--bottom) + 84px)" : "calc(var(--bottom) + 72px)" }}>
      <div className="relative mx-auto flex max-w-lg items-center gap-1 overflow-hidden rounded-2xl border border-line bg-raised p-2 pl-4 shadow-xl">
        <span className="absolute inset-y-0 left-0 bg-accent/20" style={{ width: `${Math.max(0, Math.min(1, (rest.endsAt - now) / (rest.total * 1000))) * 100}%` }} aria-hidden />
        <p className="relative mr-auto" role="timer">
          <span className="text-sm">{left > 0 ? "Rest " : "Rest over. "}</span>
          <span className="num text-2xl">{left > 0 ? clock(left) : "Go"}</span>
        </p>
        <button className="relative min-h-[44px] rounded-xl px-3 text-sm font-bold hover:bg-surface" onClick={() => adjustRest(-15)} aria-label="15 seconds less">−15</button>
        <button className="relative min-h-[44px] rounded-xl px-3 text-sm font-bold hover:bg-surface" onClick={() => adjustRest(15)} aria-label="15 seconds more">+15</button>
        <button className="icon-btn relative" onClick={stopRest} aria-label="Skip rest"><X size={20} /></button>
      </div>
    </section>
  );
}
