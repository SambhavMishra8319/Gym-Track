import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, formatDate, fromKey, toKey, todayKey, weekStart } from "../lib/dates";

/** dates: Set of "YYYY-MM-DD" keys on which the person trained. */
export default function StreakCalendar({ dates }) {
  const today = todayKey();
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const d = fromKey(first);
  const shift = (by) => setMonth(toKey(new Date(d.getFullYear(), d.getMonth() + by, 1)).slice(0, 7));
  const start = weekStart(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const shown = cells.slice(0, cells[35].startsWith(month) ? 42 : 35);
  const count = [...dates].filter((k) => k.startsWith(month)).length;
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <button className="icon-btn" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={22} /></button>
        <p className="text-center" aria-live="polite"><b className="block">{formatDate(first, { month: "long", year: "numeric" })}</b><span className="text-sm text-muted">{count} training {count === 1 ? "day" : "days"}</span></p>
        <button className="icon-btn" aria-label="Next month" disabled={month >= today.slice(0, 7)} onClick={() => shift(1)}><ChevronRight size={22} /></button>
      </div>
      <div className="mx-auto grid max-w-md grid-cols-7 gap-y-1 text-center">
        {shown.slice(0, 7).map((k) => <span key={k} className="pb-1 text-xs text-muted" aria-hidden>{formatDate(k, { weekday: "narrow" })}</span>)}
        {shown.map((k) => (
          <span key={k} aria-label={dates.has(k) ? `${formatDate(k)}, trained` : undefined}
            className={`num mx-auto flex h-10 w-10 items-center justify-center rounded-full ${!k.startsWith(month) ? "invisible" : dates.has(k) ? "bg-accent text-onaccent" : k === today ? "border-2 border-muted" : k > today ? "text-muted" : "text-ink"}`}>
            {Number(k.slice(8))}
          </span>
        ))}
      </div>
    </div>
  );
}
