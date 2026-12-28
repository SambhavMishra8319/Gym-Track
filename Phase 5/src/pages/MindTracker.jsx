import { useState } from "react";
import { Moon, Trash2 } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Choice, Empty, Field, PageHeader, Section, Stat, useConfirm, useToast } from "../components/ui";
import { ChartCard, Plot } from "../components/Charts";
import { addDays, formatDate, relativeDay, todayKey } from "../lib/dates";

const blank = () => ({ date: todayKey(), mood: "Good", stress: "Medium", sleep: "", journal: "" });
const opts = (list) => list.map((x) => [x, x]);

export default function Recovery() {
  const { mindLogs, save, remove } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [form, setForm] = useState(blank);
  const recent = mindLogs.filter((m) => m.date > addDays(todayKey(), -7) && Number(m.sleep) > 0);
  const average = recent.length ? recent.reduce((s, m) => s + Number(m.sleep), 0) / recent.length : null;
  const points = mindLogs.filter((m) => Number(m.sleep) > 0).slice(0, 14).map((m) => ({ date: m.date, value: Number(m.sleep) })).reverse();
  const loggedToday = mindLogs.some((m) => m.date === todayKey());
  const submit = (e) => {
    e.preventDefault();
    if (form.sleep && Number(form.sleep) > 24) return toast("Sleep can't be more than 24 hours.", "bad");
    save("mindLogs", { ...form, journal: form.journal.trim(), createdAt: new Date().toISOString() });
    setForm(blank());
    toast("Check-in saved.");
  };
  return (
    <>
      <PageHeader title="Recovery" sub="Muscle is built between sessions. A ten-second check-in a day is enough." back="/" />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <form className="card space-y-4" onSubmit={submit}>
          <h2 className="text-lg font-bold">{loggedToday ? "Add another check-in" : "Today's check-in"}</h2>
          <Field label="Sleep, hours"><input inputMode="decimal" className="field num text-xl" maxLength={4} placeholder="7.5" value={form.sleep} onChange={(e) => setForm({ ...form, sleep: e.target.value.replace(",", ".").replace(/[^0-9.]/g, "") })} /></Field>
          <div><p className="mb-1.5 text-sm font-semibold">Mood</p><Choice label="Mood" className="grid grid-cols-4 gap-2" value={form.mood} onChange={(mood) => setForm({ ...form, mood })} options={opts(["Low", "Okay", "Good", "Excellent"])} /></div>
          <div><p className="mb-1.5 text-sm font-semibold">Stress</p><Choice label="Stress" className="grid grid-cols-3 gap-2" value={form.stress} onChange={(stress) => setForm({ ...form, stress })} options={opts(["Low", "Medium", "High"])} /></div>
          <Field label="Notes"><textarea rows={2} className="field py-3" maxLength={1000} placeholder="Sore legs, busy week…" value={form.journal} onChange={(e) => setForm({ ...form, journal: e.target.value })} /></Field>
          <button className="btn-primary w-full">Save check-in</button>
        </form>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3"><Stat label="Average sleep, 7 days" value={average ? average.toFixed(1) : "–"} unit={average ? "h" : ""} /><Stat label="Latest mood" value={mindLogs[0]?.mood || "–"} /></div>
          {points.length > 1 && <ChartCard title="Sleep, hours" columns={["Date", "Hours"]} rows={points.map((p) => [formatDate(p.date), p.value]).reverse()}><Plot kind="bar" points={points} label="Sleep" /></ChartCard>}
        </div>
      </div>
      <Section title="Check-ins">
        {mindLogs.length ? (
          <ul className="card divide-y divide-line !py-1">
            {mindLogs.slice(0, 30).map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><b className="block">{relativeDay(m.date)}</b><span className="block text-sm text-muted">{[m.sleep && `${m.sleep} h sleep`, `${m.mood} mood`, `${String(m.stress).toLowerCase()} stress`].filter(Boolean).join(" · ")}</span>{m.journal && <span className="mt-1 block text-sm">{m.journal}</span>}</span>
                <button className="icon-btn" aria-label={`Delete check-in from ${formatDate(m.date)}`} onClick={async () => (await confirm({ title: "Delete this check-in?", action: "Delete", danger: true })) && remove("mindLogs", m.id)}><Trash2 size={18} /></button></li>
            ))}
          </ul>
        ) : <Empty icon={Moon} title="No check-ins yet" body="Log sleep and mood for a few days to see how they line up with your training." />}
      </Section>
    </>
  );
}
