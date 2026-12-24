// The loaded bar. On Home it shows the week (one pair of plates per training day); in the plate
// calculator it shows real plates. Colours follow competition plates: 25 red, 20 blue, 15 yellow, 10 green.
const STYLE = {
  25: ["#d2453a", 104, 15], 20: ["#2f78c0", 104, 14], 15: ["#e0b43a", 92, 13], 10: ["#3d9a5c", 78, 12],
  5: ["#dfe3e8", 58, 10], 2.5: ["#5d6673", 46, 8], 1.25: ["#8b95a3", 36, 7],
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
        <rect x={-W / 2 / scale + 4} y={-4.5} width={W / scale - 8} height={9} rx={3} fill="#8b95a3" />
        <rect x={-collar} y={-3} width={collar * 2} height={6} fill="#a9b2bf" />
        <rect x={-44} y={-3} width={30} height={6} fill="#6d7684" />
        <rect x={14} y={-3} width={30} height={6} fill="#6d7684" />
        {[-1, 1].map((side) => (
          <g key={side} transform={side < 0 ? "scale(-1 1)" : undefined}>
            <rect x={collar} y={-9} width={5} height={18} rx={2} fill="#a9b2bf" />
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
