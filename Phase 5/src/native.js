// Everything that touches the phone. Each call is a harmless no-op, or a web equivalent, in a browser.
import { Capacitor } from "@capacitor/core";
import { APP } from "./config/app";

export const isNative = Capacitor.isNativePlatform();
/** The phone app is not on screen, so notifications do the talking. */
export const inBackground = () => isNative && document.visibilityState === "hidden";
const REST_ID = 9001;
const REMINDER_BASE = 100;
const quiet = (p) => Promise.resolve(p).catch((err) => console.warn("Native call failed:", err));

export function buzz(kind = "light") {
  if (!isNative) return navigator.vibrate?.(kind === "success" ? [20, 60, 30] : 12);
  quiet(
    import("@capacitor/haptics").then(({ Haptics, ImpactStyle, NotificationType }) =>
      kind === "success" ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light })
    )
  );
}

let audio;
/** Browsers only allow sound after a tap, so this runs when a set is ticked. */
export function primeSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (Ctx) (audio ||= new Ctx()).resume?.();
}
export function chime() {
  if (!audio) return;
  [0, 0.18].forEach((delay, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const t = audio.currentTime + delay;
    osc.frequency.value = i ? 1175 : 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}

// Resolves to the module, never to the plugin itself: a plugin answers to any method name, so a promise would
// call its "then", which fails on the phone and silently breaks every notification.
const notifications = () => import("@capacitor/local-notifications");
// Android 8+ takes sound and importance from the channel, and people can mute each one separately.
let channels;
const setUpChannels = async (N) => {
  if (Capacitor.getPlatform() !== "android") return;
  channels ||= Promise.all([
    N.createChannel({ id: "rest", name: "Rest timer", description: "Tells you when your rest is over", importance: 4, vibration: true, visibility: 1 }),
    N.createChannel({ id: "reminders", name: "Workout reminders", importance: 3, visibility: 1 }),
  ]);
  await channels;
};
async function allowed(ask) {
  const { LocalNotifications: N } = await notifications();
  let { display } = await N.checkPermissions();
  if (display !== "granted" && ask) ({ display } = await N.requestPermissions());
  return display === "granted";
}

let restJob = 0;
export function scheduleRestAlert(endsAt, enabled) {
  if (!isNative || !enabled) return;
  const job = ++restJob;
  quiet(
    (async () => {
      if (!(await allowed(true)) || job !== restJob || endsAt < Date.now() + 1500) return;
      const { LocalNotifications: N } = await notifications();
      await setUpChannels(N);
      await N.cancel({ notifications: [{ id: REST_ID }] });
      if (job !== restJob) return;
      // Asking for an exact alarm without permission opens Android's settings on top of the workout.
      const isExactNotification = await exactAlertsAllowed();
      if (job !== restJob) return;
      await N.schedule({ notifications: [{ id: REST_ID, title: "Rest over", body: "Time for your next set.", channelId: "rest", isExactNotification, schedule: { at: new Date(endsAt), allowWhileIdle: true } }] });
    })()
  );
}
export function cancelRestAlert() {
  restJob++;
  if (!isNative) return;
  const rest = { notifications: [{ id: REST_ID }] };
  // cancel() only stops one still to come; the second call clears one already on the screen.
  quiet(notifications().then(({ LocalNotifications: N }) => Promise.all([N.cancel(rest), N.removeDeliveredNotifications(rest)])));
}

/** days: 0 = Sunday. Returns false when the person has blocked notifications. */
export async function setReminders(days, time) {
  if (!isNative) return false;
  // Ask before cancelling, so refusing permission doesn't wipe reminders that were already set.
  if (days.length && !(await allowed(true))) return false;
  const { LocalNotifications: N } = await notifications();
  await cancelReminders();
  if (!days.length) return true;
  await setUpChannels(N);
  const isExactNotification = await exactAlertsAllowed();
  const [hour, minute] = time.split(":").map(Number);
  await N.schedule({
    notifications: days.map((d) => ({
      id: REMINDER_BASE + d,
      title: "Training day",
      body: "Your session is ready when you are.",
      channelId: "reminders",
      isExactNotification, // without permission Android may be up to an hour late, but asking would open its settings at every launch
      schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
    })),
  });
  return true;
}

export async function cancelReminders() {
  if (!isNative) return;
  await quiet(notifications().then(({ LocalNotifications: N }) => N.cancel({ notifications: Array.from({ length: 7 }, (_, d) => ({ id: REMINDER_BASE + d })) })));
}
/** Reminders sync with the account but are scheduled per phone, so a new phone needs them set once. */
export async function restoreReminders(days, time) {
  if (isNative && days?.length && (await allowed(false))) await quiet(setReminders(days, time));
}

/** Android 14+ delays alarms while the phone sleeps unless the person allows exact ones. */
export async function exactAlertsAllowed() {
  if (Capacitor.getPlatform() !== "android") return true;
  const { LocalNotifications: N } = await notifications();
  return (await N.checkExactNotificationSetting()).exact_alarm === "granted";
}
export async function openExactAlertSetting() {
  const { LocalNotifications: N } = await notifications();
  return (await N.changeExactNotificationSetting()).exact_alarm === "granted";
}

/** Keeps the screen on. Returns a function that lets it sleep again. */
export function keepAwake() {
  if (!navigator.wakeLock) return () => {};
  let lock;
  let stopped = false;
  const take = () => {
    if (stopped || document.visibilityState !== "visible") return;
    navigator.wakeLock.request("screen").then((l) => (stopped ? l.release() : (lock = l)), () => {}); // refused on low battery
  };
  take();
  document.addEventListener("visibilitychange", take); // the system drops the lock whenever the app is hidden
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", take);
    lock?.release().catch(() => {});
  };
}

export async function shareText(text) {
  if (isNative) {
    const { Share } = await import("@capacitor/share");
    await Share.share({ text }).catch(() => {}); // closing the share sheet rejects
    return "shared";
  }
  if (navigator.share) {
    await navigator.share({ text }).catch(() => {});
    return "shared";
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

export async function saveFile(name, content, type) {
  if (isNative) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
    const { uri } = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: `${APP.name} export`, files: [uri] }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function syncStatusBar(theme) {
  if (!isNative) return;
  quiet(import("@capacitor/status-bar").then(({ StatusBar, Style }) => StatusBar.setStyle({ style: theme === "dark" ? Style.Dark : Style.Light })));
}
export function hideSplash() {
  if (isNative) quiet(import("@capacitor/splash-screen").then(({ SplashScreen }) => SplashScreen.hide()));
}
/** Android back button: `handler` returns true when it dealt with the press. */
export function onBackButton(handler) {
  if (!isNative) return () => {};
  let sub;
  let gone = false;
  quiet(
    import("@capacitor/app").then(async ({ App }) => {
      sub = await App.addListener("backButton", ({ canGoBack }) => {
        if (handler()) return;
        // Minimise rather than exit: a workout or rest timer may be running.
        if (canGoBack && window.location.pathname !== "/") window.history.back();
        else App.minimizeApp();
      });
      if (gone) sub.remove();
    })
  );
  return () => {
    gone = true;
    sub?.remove();
  };
}
