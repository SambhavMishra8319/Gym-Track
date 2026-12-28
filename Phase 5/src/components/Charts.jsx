import { useEffect, useId, useRef, useState } from "react";
import { formatDate, fromKey, toKey } from "../lib/dates";

// Small SVG charts sized in real pixels, so text never scales. Hover, drag or arrow keys read values.
function useWidth() {
  const ref = useRef();
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

function niceTicks(min, max, count = 3) {
  if (max === min) {
    const pad = Math.abs(max) * 0.05 || 1;
    min -= pad;
    max += pad;
  }
  const rough = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough);
  const ticks = [];
  for (let v = Math.floor(min / step) * step; ; v += step) {
    ticks.push(Math.round(v * 1000) / 1000);
    if (v >= max - 1e-9) break;
  }
  return ticks;
}
const short = (d) => formatDate(d, { day: "numeric", month: "short" });

export function ChartCard({ title, note, rows, columns, children }) {
  const [table, setTable] = useState(false);
  return (
    <figure className="card">
      <figcaption className="mb-3 flex items-start justify-between gap-3">
        <span>
          <span className="title block text-lg">{title}</span>
          {note && <span className="block text-sm text-muted">{note}</span>}
        </span>
        <button className="-my-2 min-h-[44px] shrink-0 text-sm font-semibold text-muted underline-offset-4 hover:underline" onClick={() => setTable(!table)}>
          {table ? "Chart" : "Table"}
        </button>
      </figcaption>
      {table ? (
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-sm">
            <thead><tr>{columns.map((c) => <th key={c} scope="col" className="py-1.5 pr-3 text-left font-semibold text-muted">{c}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="py-1.5 pr-3 tabular-nums">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : children}
    </figure>
  );
}

/** points: [{ date, value }]. kind: "line" | "bar". target draws a dashed reference line. */
export function Plot({ points, kind = "line", format = (v) => String(v), label, target, height = 190, xLabel = short }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const tipId = useId();
  const bar = kind === "bar";
  const values = [...points.map((p) => p.value), ...(target ? [target] : [])];
  const ticks = niceTicks(bar ? 0 : Math.min(...values), Math.max(...values, bar ? 1 : -Infinity));
  const [lo, hi] = [ticks[0], ticks[ticks.length - 1]];
  const left = Math.max(...ticks.map((t) => format(t).length)) * 6.6 + 10;
  const [top, bottom, right] = [10, 24, 12];
  const innerW = Math.max(1, width - left - right);
  const n = points.length;
  // Bars are evenly spaced periods. Lines sit at their real date, so gaps in logging look like gaps.
  const times = points.map((p) => fromKey(p.date).getTime());
  const [t0, t1] = [times[0], times[n - 1]];
  const atTime = (t) => left + (t1 > t0 ? ((t - t0) / (t1 - t0)) * innerW : innerW / 2);
  const x = (i) => (bar ? left + ((i + 0.5) * innerW) / n : atTime(times[i]));
  const y = (v) => top + (1 - (v - lo) / (hi - lo)) * (height - top - bottom);
  const base = height - bottom;
  const barW = Math.min(24, (innerW / n) * 0.62);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(innerW / 64))));
  const pick = (e) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const i = bar ? Math.floor(((px - left) / innerW) * n) : times.reduce((best, t, j) => (Math.abs(atTime(t) - px) < Math.abs(atTime(times[best]) - px) ? j : best), 0);
    setActive(Math.max(0, Math.min(n - 1, i || 0)));
  };
  const keys = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setActive((a) => Math.max(0, Math.min(n - 1, a === null ? n - 1 : a + step)));
  };
  const steps = t1 > t0 ? Math.min(Math.round((t1 - t0) / 864e5), Math.max(1, Math.floor(innerW / 90))) : 0;
  const labels = bar
    ? points.map((p, i) => ({ at: x(i), text: xLabel(p.date), anchor: "middle", show: (n - 1 - i) % every === 0 })).filter((l) => l.show)
    : Array.from({ length: steps + 1 }, (_, i) => {
        const t = t0 + (steps ? (i / steps) * (t1 - t0) : 0);
        return { at: atTime(t), text: xLabel(toKey(new Date(t + 36e5))), anchor: !steps ? "middle" : i === 0 ? "start" : i === steps ? "end" : "middle" };
      });
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join("");
  const a = active !== null && points[active] ? active : null;
  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && n > 0 && (
        <svg width={width} height={height} role="img" aria-label={`${label}. Latest: ${format(points[n - 1].value)}.`} tabIndex={0} aria-describedby={tipId}
          onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)} onKeyDown={keys} onBlur={() => setActive(null)} style={{ touchAction: "pan-y" }} className="block rounded-lg">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke="rgb(var(--line))" />
              <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="rgb(var(--muted))">{format(t)}</text>
            </g>
          ))}
          {labels.map((l, i) => <text key={i} x={l.at} y={height - 6} fontSize="11" fill="rgb(var(--muted))" textAnchor={l.anchor}>{l.text}</text>)}
          {bar && points.map((p, i) => {
            const h = Math.max(0, base - y(p.value));
            const r = Math.min(4, h);
            const [l, t] = [x(i) - barW / 2, base - h];
            return h > 0 && <path key={`${n}-${i}`} className="grow-up" style={{ animationDelay: `${Math.min(i * 40, 500)}ms` }} fill="var(--c1)" opacity={a === null || a === i ? 1 : 0.45} d={`M${l},${base}V${t + r}Q${l},${t} ${l + r},${t}H${l + barW - r}Q${l + barW},${t} ${l + barW},${t + r}V${base}Z`} />;
          })}
          {target ? (
            <line x1={left} x2={width - right} y1={y(target)} y2={y(target)} stroke="rgb(var(--muted))" strokeWidth="1.5" strokeDasharray="6 4" />
          ) : null}
          {!bar && (
            <>
              {n > 1 && <path d={`${path}L${x(n - 1)},${base}L${x(0)},${base}Z`} fill="var(--c1)" opacity="0.1" />}
              <path key={path.length} className="draw" pathLength="1" d={path} fill="none" stroke="var(--c1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {a !== null && <line x1={x(a)} x2={x(a)} y1={top} y2={base} stroke="rgb(var(--muted))" />}
              <circle cx={x(a ?? n - 1)} cy={y(points[a ?? n - 1].value)} r="5" fill="var(--c1)" stroke="rgb(var(--surface))" strokeWidth="2" />
            </>
          )}
        </svg>
      )}
      <div id={tipId} aria-live="polite">
        {a !== null && (
          <div className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-bg shadow-lg"
            style={{ left: Math.min(Math.max(x(a), 60), width - 60), transform: "translateX(-50%)" }}>
            {xLabel(points[a].date)}: {format(points[a].value)}
          </div>
        )}
      </div>
    </div>
  );
}

export function BarList({ rows, unit }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name} className="grid grid-cols-[84px_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate">{r.name}</span>
          <span className="h-4"><span className="grow-right block h-full rounded-r-[3px]" style={{ width: `${(r.value / max) * 100}%`, background: "var(--c1)" }} /></span>
          <span className="tabular-nums">{r.value}<span className="sr-only"> {unit}</span></span>
        </li>
      ))}
    </ul>
  );
}
