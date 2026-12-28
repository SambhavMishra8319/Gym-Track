/**
 * What the rest bar should do now. `left` is whole seconds, negative once the rest is over.
 * While the phone app is hidden it must do nothing: its timers may still run there, and ending the rest
 * would cancel the notification that is about to tell the person.
 */
export function restStep({ left, hidden, rang }) {
  if (left > 0 || hidden) return { ring: false, sound: false, close: false };
  return { ring: !rang, sound: !rang && left > -3, close: left <= -4 };
}
