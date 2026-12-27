import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { COLLECTIONS, clearGuest, cloudBackend, guestBackend, hasGuestData, readGuest } from "./backends";
import { DEFAULT_TARGETS, newId } from "../utils/nutrition";
import { workoutDate } from "../lib/training";
import { mergeWrites } from "../lib/backup";
import { useToast } from "../components/ui";

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

const DEFAULT_SETTINGS = {
  weightUnit: "kg",
  goal: "build muscle",
  theme: "light",
  weeklyGoal: 4,
  restSeconds: 90,
  autoRest: true,
  sound: true,
  keepAwake: true,
  program: "split",
  customExercises: [],
};
const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
const list = (map) => Object.entries(map || {}).map(([id, d]) => ({ ...d, id }));

export function StoreProvider({ user, children }) {
  const toast = useToast();
  const backend = useMemo(() => (user.isGuest ? guestBackend : cloudBackend(user.uid)), [user.uid, user.isGuest]);
  const [raw, setRaw] = useState({});
  const [failed, setFailed] = useState(false);
  const [confirmed, setConfirmed] = useState({}); // collections the server has answered for
  const [waited, setWaited] = useState(false);
  const migrated = useRef(false);

  useEffect(() => {
    setRaw({});
    setConfirmed({});
    const stops = COLLECTIONS.map((name) =>
      backend.subscribe(
        name,
        (data, fromServer) => {
          if (data) setRaw((r) => ({ ...r, [name]: data }));
          if (fromServer) setConfirmed((c) => (c[name] ? c : { ...c, [name]: true }));
        },
        (err) => {
          console.error(`Could not load ${name}:`, err);
          setFailed(true);
          setRaw((r) => ({ ...r, [name]: r[name] || {} }));
        }
      )
    );
    const t = setTimeout(() => setWaited(true), 8000);
    return () => {
      clearTimeout(t);
      stops.forEach((s) => s());
    };
  }, [backend]);

  const loaded = COLLECTIONS.every((c) => raw[c]);
  const ready = loaded || waited;
  // Until the server has answered, "no data" may only mean "no signal". Never treat it as a new account.
  const synced = COLLECTIONS.every((c) => confirmed[c]);

  // Local state updates at once. The cloud write is not awaited: offline it would never settle,
  // and Firestore keeps it queued on disk until there is a connection.
  const save = useCallback(
    (name, data, id = newId()) => {
      const clean = JSON.parse(JSON.stringify(data));
      delete clean.id;
      setRaw((r) => ({ ...r, [name]: { ...r[name], [id]: { ...r[name]?.[id], ...clean } } }));
      backend.set(name, id, clean).catch((err) => {
        console.error(`Could not save ${name}:`, err);
        toast(user.isGuest ? "This device is out of storage. Create an account to keep logging." : "That didn't save to your account. Please try again.", "bad");
      });
      return id;
    },
    [backend, toast, user.isGuest]
  );
  const remove = useCallback(
    (name, id) => {
      setRaw((r) => {
        const next = { ...r[name] };
        delete next[id];
        return { ...r, [name]: next };
      });
      backend.remove(name, id).catch((err) => {
        console.error(`Could not delete from ${name}:`, err);
        toast("That didn't delete from your account. Please try again.", "bad");
      });
    },
    [backend, toast]
  );

  // Someone who tried the app as a guest and then signed in keeps what they logged.
  useEffect(() => {
    if (user.isGuest || !loaded || !synced || failed || migrated.current || !hasGuestData()) return;
    migrated.current = true;
    Promise.all(mergeWrites(raw, readGuest(), user.uid).map((w) => backend.set(w.name, w.id, w.data)))
      .then(() => {
        clearGuest();
        toast("Your guest workouts are now in your account.");
      })
      .catch((err) => console.error("Guest data stays on this device for now:", err));
  }, [backend, failed, loaded, synced, raw, toast, user.isGuest, user.uid]);

  /** Adds a parsed backup to this account. Resolves to how many entries were new. */
  const restore = useCallback(
    async (data) => {
      const writes = mergeWrites(raw, data, user.isGuest ? "" : user.uid);
      setRaw((r) => {
        const next = { ...r };
        for (const w of writes) next[w.name] = { ...next[w.name], [w.id]: { ...next[w.name]?.[w.id], ...w.data } };
        return next;
      });
      const jobs = Promise.all(writes.map((w) => backend.set(w.name, w.id, w.data)));
      // Offline, cloud writes wait on disk and never settle, so don't hold the screen for them.
      await (user.isGuest || navigator.onLine ? jobs : Promise.race([jobs, new Promise((r) => setTimeout(r, 1500))]));
      return writes.length;
    },
    [backend, raw, user.isGuest, user.uid]
  );

  const value = useMemo(() => {
    const prefs = raw.settings?.preferences || {};
    const settings = { ...DEFAULT_SETTINGS, ...prefs, targets: { ...DEFAULT_TARGETS, ...prefs.targets } };
    const workouts = list(raw.workouts).map((w) => ({ ...w, date: workoutDate(w) })).sort(byDateDesc);
    return {
      user,
      ready,
      failed,
      synced,
      restore,
      settings,
      unit: settings.weightUnit === "lbs" ? "lbs" : "kg",
      profile: raw.profile?.me || {},
      workouts,
      templates: list(raw.templates),
      weights: list(raw.weights).sort(byDateDesc),
      bodyMetrics: list(raw.bodyMetrics).sort(byDateDesc),
      mindLogs: list(raw.mindLogs).sort(byDateDesc),
      goals: list(raw.goals),
      customFoods: list(raw.customFoods),
      diet: raw.diet || {},
      raw,
      backend,
      save,
      remove,
      saveSettings: (patch) => save("settings", patch, "preferences"),
      saveProfile: (patch) => save("profile", patch, "me"),
    };
  }, [raw, ready, failed, synced, restore, user, backend, save, remove]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
