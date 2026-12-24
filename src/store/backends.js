// Two places data can live, with one interface: subscribe / set / remove.
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { db } from "../firebase/config";

export const COLLECTIONS = ["workouts", "templates", "weights", "bodyMetrics", "mindLogs", "goals", "customFoods", "diet", "settings", "profile"];

// Firestore can't hold a list inside a list, so servings travel as { name, grams }.
export const encode = (name, data) => (name === "customFoods" && data.servings ? { ...data, servings: data.servings.map((s) => (Array.isArray(s) ? { name: s[0], grams: s[1] } : s)) } : data);
export const decode = (name, data) => (name === "customFoods" ? { ...data, servings: (data.servings || []).map((s) => (Array.isArray(s) ? s : [s.name, s.grams])) } : data);

// ---- Cloud. Paths match version 1, so existing accounts keep their data. ----
export function cloudBackend(uid) {
  const col = (name) => {
    if (name === "goals") return collection(db, "goals");
    if (name === "diet") return collection(db, "diet_logs", uid, "logs");
    return collection(db, "users", uid, name);
  };
  const ref = (name, id) => (name === "profile" ? doc(db, "users", uid) : doc(col(name), id));
  return {
    kind: "cloud",
    /** onData(entries, fromServer). fromServer is false while all we have is the copy on this device. */
    subscribe(name, onData, onError) {
      const meta = { includeMetadataChanges: true };
      if (name === "profile") {
        return onSnapshot(ref("profile"), meta, (s) => onData(s.exists() ? { me: s.data() } : {}, !s.metadata.fromCache), onError);
      }
      const source = name === "goals" ? query(col("goals"), where("uid", "==", uid)) : col(name);
      let first = true;
      return onSnapshot(
        source,
        meta,
        (snap) => {
          // Metadata-only updates report the connection; the entries themselves are unchanged.
          const changed = first || snap.docChanges().length > 0;
          first = false;
          onData(changed ? Object.fromEntries(snap.docs.map((d) => [d.id, decode(name, d.data())])) : null, !snap.metadata.fromCache);
        },
        onError
      );
    },
    // async, so data Firestore refuses becomes a rejected promise the caller reports, not a crash.
    async set(name, id, data) {
      await setDoc(ref(name, id), name === "goals" ? { ...data, uid } : encode(name, data), { merge: true });
    },
    async remove(name, id) {
      await deleteDoc(ref(name, id));
    },
  };
}

// ---- Guest: this device only. ----
const PREFIX = "gymtrack:guest:";
const read = (name) => {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + name)) || {};
  } catch {
    return {};
  }
};
export const guestBackend = {
  kind: "guest",
  subscribe(name, onData) {
    onData(read(name), true);
    return () => {};
  },
  async set(name, id, data) {
    const all = read(name);
    localStorage.setItem(PREFIX + name, JSON.stringify({ ...all, [id]: { ...all[id], ...data } }));
  },
  async remove(name, id) {
    const all = read(name);
    delete all[id];
    localStorage.setItem(PREFIX + name, JSON.stringify(all));
  },
};
export const readGuest = () => Object.fromEntries(COLLECTIONS.map((c) => [c, read(c)]));
export const hasGuestData = () => COLLECTIONS.some((c) => c !== "settings" && Object.keys(read(c)).length > 0);
export const clearGuest = () => COLLECTIONS.forEach((c) => localStorage.removeItem(PREFIX + c));
