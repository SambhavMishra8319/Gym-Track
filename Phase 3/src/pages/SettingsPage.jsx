import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { clearGuest } from "../store/backends";
import { deleteAccount, logOut, needsEmailConfirmed, sendConfirmation, sendPasswordLink, usesPassword } from "../store/account";
import { Choice, Field, PageHeader, Section, Sheet, Toggle, useConfirm, useToast } from "../components/ui";
import { BodyDetails, GOALS } from "../components/TargetsForm";
import { calculateTargets } from "../utils/nutrition";
import { toDisplay, toKg } from "../lib/units";
import { todayKey } from "../lib/dates";
import { workoutsToCsv } from "../lib/export";
import { authMessage, reauthMessage } from "../lib/authErrors";
import { APP } from "../config/app";
import { createBackup, parseBackup } from "../lib/backup";
import { exactAlertsAllowed, isNative, openExactAlertSetting, saveFile, setReminders } from "../native";

const DAY_LETTERS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];
const TARGETS = [["calories", "Calories, kcal", 800, 8000], ["protein", "Protein, g", 20, 500], ["carbs", "Carbs, g", 20, 1200], ["fat", "Fat, g", 15, 400], ["water", "Water, L", 0.5, 10]];

export default function SettingsPage({ onExitGuest }) {
  const store = useStore();
  const { settings, saveSettings, user, unit, raw, workouts, restore } = store;
  const filePicker = useRef();
  const [exact, setExact] = useState(true);
  useEffect(() => {
    exactAlertsAllowed().then(setExact, () => {});
  }, []);
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [sheet, setSheet] = useState(null);

  useEffect(() => {
    if (hash === "#targets") document.getElementById("targets")?.scrollIntoView();
  }, [hash]);

  const reminderDays = settings.reminderDays || [];
  const reminderTime = settings.reminderTime || "18:00";
  const updateReminders = async (days, time) => {
    const ok = await setReminders(days, time).catch(() => false);
    if (!ok) return toast("Allow notifications for this app in your phone's settings first.", "bad");
    saveSettings({ reminderDays: days, reminderTime: time });
  };
  const exportJson = () => {
    saveFile(`gymtrack-backup-${todayKey()}.json`, createBackup(raw, APP), "application/json").catch(() => toast("The export didn't work. Please try again.", "bad"));
  };
  const exportCsv = () => saveFile(`gymtrack-workouts-${todayKey()}.csv`, `\ufeff${workoutsToCsv(workouts)}`, "text/csv").catch(() => toast("The export didn't work. Please try again.", "bad"));
  const importFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 50e6) throw new Error("That file is too large to be a GymTrack backup.");
      const { data, count, skipped } = parseBackup(await file.text());
      const note = skipped ? ` ${skipped} damaged ${skipped === 1 ? "entry" : "entries"} will be left out.` : "";
      if (!(await confirm({ title: "Restore this backup?", body: `It holds ${count.toLocaleString()} entries. Anything missing here is added, and nothing you have now is replaced.${note}`, action: "Restore" }))) return;
      const added = await restore(data);
      toast(added ? `Restored ${added.toLocaleString()} ${added === 1 ? "entry" : "entries"}.` : "Everything in that backup was already here.");
    } catch (err) {
      toast(err.code ? "Some entries couldn't be saved. Try restoring again." : err.message, "bad");
    }
  };
  const email = async (send, done) => {
    try {
      await send();
      toast(done);
    } catch (err) {
      toast(authMessage(err), "bad");
    }
  };
  const signOut = async () => {
    if (!(await confirm({ title: "Log out?", body: navigator.onLine ? "Your data stays in your account and is removed from this device." : "You're offline. Anything not uploaded yet stays on this device until you log in here again.", action: "Log out" }))) return;
    await logOut();
    navigate("/login", { replace: true });
  };
  const eraseGuest = async () => {
    if (!(await confirm({ title: "Erase everything on this device?", body: "All workouts, food and measurements logged as a guest are deleted for good.", action: "Erase", danger: true }))) return;
    clearGuest();
    localStorage.removeItem("gymtrack:draft:guest");
    onExitGuest();
  };

  return (
    <>
      <PageHeader title="Settings" back="/" />
      {user.isGuest && (
        <section className="card border border-accent">
          <h2 className="font-bold">You're using a guest profile</h2>
          <p className="mt-1 text-muted">Your data is only on this device. Clearing the app or losing the phone erases it. An account keeps it safe and in sync.</p>
          <button className="btn-primary mt-4" onClick={() => onExitGuest("/signup")}>Create an account</button>
        </section>
      )}
      <div className="grid items-start gap-x-6 lg:grid-cols-2">
        <Section title="Training">
          <div className="card space-y-5">
            <div><p className="mb-1.5 text-sm font-semibold">Weights in</p><Choice label="Weight unit" value={unit} onChange={(weightUnit) => saveSettings({ weightUnit })} options={[["kg", "Kilograms"], ["lbs", "Pounds"]]} /></div>
            <div><p className="mb-1.5 text-sm font-semibold">Training days a week</p><Choice label="Training days a week" className="grid grid-cols-7 gap-1.5" value={settings.weeklyGoal} onChange={(weeklyGoal) => saveSettings({ weeklyGoal })} options={[1, 2, 3, 4, 5, 6, 7].map((n) => [n, n])} /></div>
            <Field label="Rest between sets"><select className="field" value={settings.restSeconds} onChange={(e) => saveSettings({ restSeconds: Number(e.target.value) })}>{[30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map((s) => <option key={s} value={s}>{s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} sec` : ""}`}</option>)}</select></Field>
            <div className="divide-y divide-line">
              <Toggle label="Start rest automatically" hint="When you tick a set" checked={settings.autoRest} onChange={(autoRest) => saveSettings({ autoRest })} />
              <Toggle label="Alert when rest ends" hint={isNative ? "Sound, and a notification if your phone is locked" : "Sound"} checked={settings.sound} onChange={(sound) => saveSettings({ sound })} />
              {!exact && settings.sound && (
                <div className="py-3">
                  <p className="font-semibold">Rest alerts may arrive late</p>
                  <p className="text-sm text-muted">Android delays them while the phone sleeps. Allow exact alarms to fix it.</p>
                  <button className="btn-soft mt-3 !min-h-[44px] text-sm" onClick={() => openExactAlertSetting().then(setExact, () => {})}>Allow exact alarms</button>
                </div>
              )}
              <Toggle label="Keep the screen on" hint="While you're logging a workout" checked={settings.keepAwake} onChange={(keepAwake) => saveSettings({ keepAwake })} />
            </div>
          </div>
        </Section>

        <Section title="Appearance">
          <div className="card"><Choice label="Theme" className="grid grid-cols-3 gap-2" value={settings.theme} onChange={(theme) => saveSettings({ theme })} options={[["dark", "Dark"], ["light", "Light"], ["system", "Match phone"]]} /></div>
        </Section>

        <Section title="Reminders">
          <div className="card">
            {isNative ? (
              <div className="space-y-4">
                <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Reminder days">
                  {DAY_LETTERS.map(([d, l]) => { const on = reminderDays.includes(d); return <button key={d} aria-pressed={on} onClick={() => updateReminders(on ? reminderDays.filter((x) => x !== d) : [...reminderDays, d], reminderTime)} className={`min-h-[44px] rounded-xl text-xs font-bold ${on ? "bg-accent text-onaccent" : "bg-raised text-muted"}`}>{l}</button>; })}
                </div>
                <Field label="Time"><input type="time" className="field" value={reminderTime} onChange={(e) => e.target.value && updateReminders(reminderDays, e.target.value)} /></Field>
              </div>
            ) : <p className="text-muted">Workout reminders are available in the phone app.</p>}
          </div>
        </Section>

        <Section title="Food targets">
          <div id="targets" className="card scroll-mt-6">
            <p className="num text-3xl">{settings.targets.calories.toLocaleString()}<span className="text-lg text-muted"> kcal</span></p>
            <p className="mt-1 text-muted">{settings.targets.protein} g protein, {settings.targets.carbs} g carbs, {settings.targets.fat} g fat, {settings.targets.water} L water</p>
            <div className="mt-4 grid grid-cols-2 gap-2"><button className="btn-soft" onClick={() => setSheet("calculate")}>Calculate</button><button className="btn-soft" onClick={() => setSheet("manual")}>Set by hand</button></div>
          </div>
        </Section>

        <Section title="Your data">
          <div className="card !p-2">
            <button className="row" onClick={exportCsv} disabled={!workouts.length}><span className="flex-1"><b className="block">Export workouts</b><span className="text-sm text-muted">Spreadsheet (CSV)</span></span><ChevronRight size={18} className="text-muted" /></button>
            <button className="row" onClick={exportJson}><span className="flex-1"><b className="block">Export everything</b><span className="text-sm text-muted">Full backup file (JSON)</span></span><ChevronRight size={18} className="text-muted" /></button>
            <button className="row" onClick={() => filePicker.current.click()}><span className="flex-1"><b className="block">Restore from a backup</b><span className="text-sm text-muted">Adds what's missing, replaces nothing</span></span><ChevronRight size={18} className="text-muted" /></button>
            <input ref={filePicker} type="file" accept=".json,application/json" className="hidden" aria-label="Backup file" onChange={importFile} />
          </div>
        </Section>

        <Section title="About">
          <div className="card !p-2">
            <a className="row" href={`mailto:${APP.supportEmail}?subject=${encodeURIComponent(`${APP.name} ${APP.version}`)}`}><span className="flex-1 font-semibold">Contact support</span><ChevronRight size={18} className="text-muted" /></a>
            <Link className="row" to="/privacy"><span className="flex-1 font-semibold">Privacy policy</span><ChevronRight size={18} className="text-muted" /></Link>
            <Link className="row" to="/terms"><span className="flex-1 font-semibold">Terms of use</span><ChevronRight size={18} className="text-muted" /></Link>
            <p className="px-3 py-3 text-sm text-muted">Version {APP.version}</p>
          </div>
        </Section>
      </div>

      <Section title="Account">
        {!user.isGuest && usesPassword() && (
          <div className="card mb-3 !p-2">
            {needsEmailConfirmed() && <button className="row" onClick={() => email(sendConfirmation, `Sent to ${user.email}. Open the link in it.`)}><span className="flex-1"><b className="block">Confirm your email</b><span className="text-sm text-muted">So you can get back in if you forget your password</span></span><ChevronRight size={18} className="text-muted" /></button>}
            <button className="row" onClick={() => email(sendPasswordLink, `A link to change it was sent to ${user.email}.`)}><span className="flex-1"><b className="block">Change password</b><span className="text-sm text-muted">We'll email you a link</span></span><ChevronRight size={18} className="text-muted" /></button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {user.isGuest ? <button className="btn-bad" onClick={eraseGuest}>Erase guest data</button> : (
            <><button className="btn-soft" onClick={signOut}>Log out</button><button className="btn-bad" onClick={() => setSheet("delete")}>Delete account</button></>
          )}
        </div>
      </Section>

      {sheet === "calculate" && <CalculateSheet onClose={() => setSheet(null)} />}
      {sheet === "manual" && <ManualSheet onClose={() => setSheet(null)} />}
      {sheet === "delete" && <DeleteSheet onClose={() => setSheet(null)} />}
    </>
  );
}

function CalculateSheet({ onClose }) {
  const { settings, saveSettings, unit, weights } = useStore();
  const [f, setF] = useState({ age: settings.age || "", height: settings.height || "", sex: settings.sex || "none", activity: settings.activity || "light", goal: settings.goal, weight: weights[0] ? toDisplay(weights[0].weight, unit) : "" });
  const targets = calculateTargets({ ...f, weight: toKg(f.weight, unit) });
  return (
    <Sheet title="Calculate targets" onClose={onClose}>
      <BodyDetails value={f} onChange={setF} unit={unit} />
      <p className="mb-1.5 mt-4 text-sm font-semibold">Goal</p>
      <Choice label="Goal" value={f.goal} onChange={(goal) => setF({ ...f, goal })} options={GOALS} />
      <div className="mt-5 rounded-2xl bg-raised p-4" aria-live="polite">
        {targets ? <><p className="num text-3xl">{targets.calories.toLocaleString()}<span className="text-lg text-muted"> kcal a day</span></p><p className="mt-1 text-sm text-muted">{targets.protein} g protein, {targets.carbs} g carbs, {targets.fat} g fat, {targets.water} L water</p></> : <p className="text-sm text-muted">Fill in age (18 or over), height and weight to see your targets.</p>}
      </div>
      <p className="mt-3 text-sm text-muted">An estimate from the Mifflin-St Jeor formula, not medical advice.</p>
      <button className="btn-primary mt-4 w-full" disabled={!targets} onClick={() => { saveSettings({ targets, age: f.age, height: f.height, sex: f.sex, activity: f.activity, goal: f.goal }); onClose(); }}>Use these targets</button>
    </Sheet>
  );
}

function ManualSheet({ onClose }) {
  const { settings, saveSettings } = useStore();
  const [f, setF] = useState(() => Object.fromEntries(TARGETS.map(([k]) => [k, String(settings.targets[k])])));
  const bad = TARGETS.find(([k, , lo, hi]) => !(Number(f[k]) >= lo && Number(f[k]) <= hi));
  return (
    <Sheet title="Set targets by hand" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">{TARGETS.map(([k, l]) => <Field key={k} label={l}><input inputMode="decimal" className="field num text-lg" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^0-9.]/g, "").slice(0, 5) })} /></Field>)}</div>
      {bad && <p className="mt-3 text-sm text-bad">{bad[1].split(",")[0]} should be between {bad[2]} and {bad[3]}.</p>}
      <button className="btn-primary mt-5 w-full" disabled={Boolean(bad)} onClick={() => { saveSettings({ targets: Object.fromEntries(TARGETS.map(([k]) => [k, Number(f[k])])) }); onClose(); }}>Save targets</button>
    </Sheet>
  );
}

function DeleteSheet({ onClose }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const needsPassword = usesPassword();
  const submit = async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return setError("Connect to the internet to delete your account.");
    setBusy(true);
    setError("");
    try {
      await deleteAccount(password);
    } catch (err) {
      if (!err.code?.startsWith("auth/")) console.error("Account deletion failed:", err);
      setError(err.code?.startsWith("auth/") ? reauthMessage(err) : "Some data couldn't be deleted, so your account is still open. Please try again.");
      setBusy(false);
    }
  };
  return (
    <Sheet title="Delete your account" onClose={() => !busy && onClose()}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-muted">This deletes your account and every workout, plan, food log and measurement in it. It can't be undone. Export your data first if you want a copy.</p>
        {needsPassword && <Field label="Your password"><input type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
        {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
        <button className="btn-bad w-full" disabled={busy}>{busy ? "Deleting…" : "Delete account and all data"}</button>
      </form>
    </Sheet>
  );
}
