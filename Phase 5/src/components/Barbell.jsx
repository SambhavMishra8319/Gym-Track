import { useId, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { formatDate } from "../lib/dates";
import { useDrag } from "../lib/motion";

// The loaded bar. On Home it shows the week (one pair of plates per training day); in the plate
// calculator it shows real plates. Colours follow competition plates: 25 red, 20 blue, 15 yellow, 10 green.
const STYLE = {
  25: ["#b5432f", 104, 15], 20: ["#46708f", 104, 14], 15: ["#dda63f", 92, 13], 10: ["#6d7d3f", 78, 12],
  5: ["#c9bba1", 58, 10], 2.5: ["#6b6254", 46, 8], 1.25: ["#978c7a", 36, 7],
};
const LB_STYLE = { 45: STYLE[20], 35: STYLE[15], 25: STYLE[10], 10: STYLE[5], 5: STYLE[2.5], 2.5: STYLE[1.25] };
const WEEK = [25, 20, 15, 10, 25, 20, 15].map((p) => STYLE[p]);

function Bar({ plates, label, animate }) {
  const W = 360;
  const H = 112;
  const mid = H / 2;
  const collar = 74; // distance from centre to the inside collar
  let offset = collar + 7;
  const placed = plates.map(({ look, ghost }) => {
    const [fill, height, width] = look;
    const x = offset;
    offset += width + (ghost ? 4 : 2);
    return { fill, height, width, x, ghost };
  });
  const scale = Math.min(1, (W / 2 - 8) / (offset + 8));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
      <g transform={`translate(${W / 2} ${mid}) scale(${scale})`}>
        <rect x={-W / 2 / scale + 4} y={-4.5} width={W / scale - 8} height={9} rx={3} fill="#8f8778" />
        <rect x={-collar} y={-3} width={collar * 2} height={6} fill="#aba290" />
        <rect x={-44} y={-3} width={30} height={6} fill="#6b6254" />
        <rect x={14} y={-3} width={30} height={6} fill="#6b6254" />
        {[-1, 1].map((side) => (
          <g key={side} transform={side < 0 ? "scale(-1 1)" : undefined}>
            <rect x={collar} y={-9} width={5} height={18} rx={2} fill="#aba290" />
            {placed.map((p, i) => (
              <rect
                key={i}
                x={p.x + (p.ghost ? 0.75 : 0)}
                y={-p.height / 2 + (p.ghost ? 0.75 : 0)}
                width={p.width - (p.ghost ? 1.5 : 0)}
                height={p.height - (p.ghost ? 1.5 : 0)}
                rx={4}
                fill={p.ghost ? "none" : p.fill}
                stroke={p.ghost ? "rgb(var(--muted))" : "none"}
                strokeOpacity={0.55}
                strokeWidth={1.5}
                strokeDasharray={p.ghost ? "4 4" : undefined}
                className={animate && !p.ghost ? "plate-in" : undefined}
                style={animate ? { "--from": "60px", animationDelay: `${i * 90}ms` } : undefined}
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

export function WeekBarbell({ done, goal }) {
  const total = Math.min(7, Math.max(done, goal));
  const plates = Array.from({ length: total }, (_, i) => ({ look: WEEK[i], ghost: i >= done }));
  return <Bar plates={plates} animate label={`${done} of ${goal} training days done this week`} />;
}

export function LoadedBarbell({ plates, unit }) {
  const styles = unit === "lbs" ? LB_STYLE : STYLE;
  return <Bar plates={plates.map((p) => ({ look: styles[p] }))} label={plates.length ? `Each side: ${plates.join(", ")} ${unit}` : "Empty bar"} />;
}
export const plateColor = (plate, unit) => (unit === "lbs" ? LB_STYLE : STYLE)[plate][0];

/** The face of a competition plate, in the current text colour so it works on any section. */
export function PlateFace({ kg }) {
  const id = useId();
  return (
    <svg viewBox="0 0 400 400" className="plate-roll block w-full" aria-hidden>
      <defs><path id={id} d="M200,200 m-138,0 a138,138 0 1,1 276,0 a138,138 0 1,1 -276,0" /></defs>
      <g fill="none" stroke="currentColor">
        <circle cx="200" cy="200" r="190" strokeWidth="18" opacity="0.16" />
        <circle cx="200" cy="200" r="104" strokeWidth="5" opacity="0.22" />
        <circle cx="200" cy="200" r="58" strokeWidth="30" opacity="0.16" />
        <circle cx="200" cy="200" r="28" strokeWidth="5" opacity="0.3" />
      </g>
      <g fill="currentColor" opacity="0.15" style={{ fontSize: 46, fontWeight: 900, fontStretch: "125%" }}>
        {[25, 75].map((at) => <text key={at}><textPath href={`#${id}`} startOffset={`${at}%`} textAnchor="middle">{kg} KG</textPath></text>)}
      </g>
    </svg>
  );
}

const RACK = [["rgb(var(--ink))", "rgb(var(--bg))"], ["#b5532f", "#fff"], ["#d3b482", "#16130f"], ["#5f6d38", "#fff"], ["#fbf8f1", "#16130f"]];
const edge = "inset 3px 0 rgb(255 255 255 / 0.22), inset -3px 0 rgb(0 0 0 / 0.2)";
const Sleeve = () => (
  <>
    <span className="absolute left-0 right-1 top-1/2 h-3.5 -translate-y-1/2 rounded-r-[3px] bg-steel" />
    <span className="absolute left-0 top-1/2 h-14 w-3 -translate-y-1/2 rounded-[3px] bg-steel" style={{ boxShadow: edge }} />
  </>
);

/**
 * The week as a loaded bar. A training day is a plate with that workout's name on its edge, taller the more was
 * lifted. days: [{ date, name, id, volume }] Monday first; id is empty on days without a workout.
 * Swipe for other weeks, tap a plate to pull it out and see what's on it.
 */
export function WeekRack({ days, today, label: title, picked, onPick, onBack, onNext, turn }) {
  const plates = useRef();
  const drag = useDrag({
    axis: "x",
    // Pulling past this week stretches a little and springs back.
    onMove: (px) => { plates.current.style.transform = `translateX(${px < 0 && !onNext ? px / 5 : px}px)`; },
    onEnd: (px) => {
      const el = plates.current;
      el.style.transition = "transform 0.25s ease-out";
      el.style.transform = "";
      setTimeout(() => { el.style.transition = ""; }, 250);
      if (px > 60) onBack();
      else if (px < -60) onNext?.();
    },
  });
  const top = Math.max(1, ...days.map((d) => d.volume));
  let loaded = 0;
  return (
    <div>
      <div className="-mx-3 mb-1 flex items-center justify-between">
        <button className="icon-btn" aria-label="Previous week" onClick={onBack}><ChevronLeft size={22} /></button>
        <p className="font-bold" aria-live="polite">{title}</p>
        <button className="icon-btn" aria-label="Next week" disabled={!onNext} onClick={onNext}><ChevronRight size={22} /></button>
      </div>
    <div className="relative -mx-4 touch-pan-y select-none overflow-clip pl-7 pr-4 sm:mx-0" {...drag}>
      <div className="absolute left-0 right-4 top-0 h-[232px] sm:h-[280px]" aria-hidden><Sleeve /></div>
      <div ref={plates}>
      <ol key={days[0].date} className={`${turn > 0 ? "week-next" : turn < 0 ? "week-back" : ""} relative flex h-[232px] items-center gap-1 sm:h-[280px] sm:gap-1.5`}>
        {days.map((d) => {
          const label = formatDate(d.date, { weekday: "long" });
          if (!d.id) {
            return (
              <li key={d.date} className="flex h-full flex-1 items-center justify-center">
                {d.date === today ? (
                  <Link to="/add" aria-label={`${label}, today. Start a workout`} className="flex h-[58%] w-full max-w-[84px] items-center justify-center rounded-[7px] border-[3px] border-dashed border-accenttext bg-bg text-accenttext transition active:scale-95">
                    <Play size={20} fill="currentColor" aria-hidden />
                  </Link>
                ) : <span className="sr-only">{label}, no workout</span>}
              </li>
            );
          }
          const i = loaded++;
          const [background, color] = RACK[i % RACK.length];
          return (
            <li key={d.date} className={`${turn ? "" : "rack-plate"} flex h-full flex-1 items-center justify-center`} style={{ animationDelay: `${i * 90}ms` }}>
              <button aria-expanded={picked === d.date} aria-label={`${label}: ${d.name}`} onClick={() => onPick(picked === d.date ? null : d.date)} className={`flex w-full max-w-[84px] items-center justify-center overflow-hidden rounded-[7px] transition duration-300 active:scale-95 ${picked === d.date ? "-translate-y-1.5 scale-[1.04]" : picked ? "brightness-75 saturate-50" : ""}`} style={{ height: `${62 + 30 * (d.volume / top)}%`, background, color, boxShadow: edge }}>
                <span className="num max-h-[88%] truncate text-[19px] leading-none sm:text-2xl" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{d.name}</span>
              </button>
            </li>
          );
        })}
      </ol>
      </div>
      <div className="flex gap-1 pt-2 text-center text-sm font-semibold text-muted sm:gap-1.5" aria-hidden>
        {days.map((d) => <span key={d.date} className={`flex-1 ${d.date === today ? "text-ink" : ""}`}>{formatDate(d.date, { weekday: "narrow" })}</span>)}
      </div>
    </div>
    </div>
  );
}

/** Decoration for the first screen: a sleeve loaded from heavy to light, running off the left edge. */
export function HeroSleeve() {
  return (
    <div className="relative -mx-5 h-56 overflow-hidden" aria-hidden>
      <div className="absolute inset-y-0 left-0 right-10"><Sleeve /></div>
      <div className="relative flex h-full items-center gap-1.5 pl-8">
        {[[25, 100], [20, 100], [15, 88], [10, 72], [5, 52]].map(([kg, h], i) => (
          <span key={kg} className="rack-plate flex w-[15%] items-start justify-center rounded-[8px] pt-3" style={{ height: `${h}%`, background: RACK[i][0], color: RACK[i][1], boxShadow: edge, animationDelay: `${i * 80}ms` }}>
            <span className="num text-3xl leading-none">{kg}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** One side of the bar, small, for the set you are about to do. */
export function SideLoad({ plates, unit }) {
  const styles = unit === "lbs" ? LB_STYLE : STYLE;
  return (
    <span className="relative flex h-11 shrink-0 items-center gap-[2px] px-3" aria-hidden>
      <span className="absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 rounded-r-sm bg-steel" />
      <span className="absolute left-1.5 top-1/2 h-4 w-1 -translate-y-1/2 rounded-sm bg-steel" />
      {plates.map((p, i) => <span key={`${plates.join()}-${i}`} className="load-in relative rounded-[2px]" style={{ animationDelay: `${i * 70}ms`, background: styles[p][0], height: styles[p][1] * 0.42, width: Math.max(4, styles[p][2] * 0.6) }} />)}
    </span>
  );
}
