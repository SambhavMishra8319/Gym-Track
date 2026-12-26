// Phone features against a stand-in for Capacitor. Like the real one, the plugin answers to any method name and
// refuses the ones the phone doesn't have, "then" included.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as nodeModule from "node:module";

const calls = [];
globalThis.testPlugin = new Proxy({}, {
  get: (_, method) => (...args) => {
    calls.push([method, ...args]);
    const answers = { checkPermissions: { display: "granted" }, requestPermissions: { display: "granted" }, checkExactNotificationSetting: { exact_alarm: "denied" }, changeExactNotificationSetting: { exact_alarm: "granted" }, createChannel: {}, schedule: {}, cancel: {}, removeDeliveredNotifications: {} };
    return method in answers ? Promise.resolve(answers[method]) : Promise.reject(new Error(`"LocalNotifications.${String(method)}()" is not implemented on android`));
  },
});
const source = (code) => ({ url: `data:text/javascript,${encodeURIComponent(code)}`, shortCircuit: true });
const FAKES = {
  "@capacitor/core": source('export const Capacitor = { isNativePlatform: () => true, getPlatform: () => "android" };'),
  "@capacitor/local-notifications": source("export const LocalNotifications = globalThis.testPlugin;"),
};
const skip = nodeModule.registerHooks ? false : "needs Node 22.15";
if (!skip) nodeModule.registerHooks({ resolve: (name, context, next) => FAKES[name] || next(name === "./config/app" ? "./config/app.js" : name, context) });
const native = skip ? null : await import("../src/native.js");
const done = async (method) => { for (let i = 0; i < 100 && !calls.some(([m]) => m === method); i++) await new Promise((r) => setTimeout(r, 5)); return calls.find(([m]) => m === method)?.[1]; };

test("rest alert reaches the phone", { skip }, async () => {
  calls.length = 0;
  const endsAt = Date.now() + 60_000;
  native.scheduleRestAlert(endsAt, true);
  const sent = await done("schedule");
  assert.equal(sent?.notifications[0].schedule.at.getTime(), endsAt);
  assert.equal(sent.notifications[0].isExactNotification, false, "would open Android's settings mid-workout");
  assert.ok(!calls.some(([m]) => m === "then"), "the plugin was treated as a promise");
});
test("ending a rest stops the alert and clears one already showing", { skip }, async () => {
  calls.length = 0;
  native.cancelRestAlert();
  assert.equal((await done("removeDeliveredNotifications")).notifications[0].id, 9001);
  assert.equal((await done("cancel")).notifications[0].id, 9001);
});
test("reminders and exact alarms reach the phone", { skip }, async () => {
  calls.length = 0;
  assert.equal(await native.setReminders([1, 0], "07:30"), true);
  assert.ok((await done("schedule")).notifications.every((n) => n.isExactNotification === false), "would open Android's settings at every launch");
  assert.deepEqual((await done("schedule")).notifications.map((n) => n.schedule.on), [{ weekday: 2, hour: 7, minute: 30 }, { weekday: 1, hour: 7, minute: 30 }]);
  assert.equal(await native.exactAlertsAllowed(), false);
  assert.equal(await native.openExactAlertSetting(), true);
  assert.ok(!calls.some(([m]) => m === "then"));
});
