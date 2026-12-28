// Movement that needs JavaScript. All of it stays still for people who ask their phone for less motion.
import { useEffect, useRef, useState } from "react";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs from the number shown now to the new one, fast first and settling at the end. */
export function useTween(value, ms = 800) {
  const [shown, setShown] = useState(() => (calm() ? value : 0));
  const at = useRef(shown);
  useEffect(() => {
    const from = at.current;
    const set = (v) => { at.current = v; setShown(v); };
    if (calm() || from === value) return set(value);
    let frame;
    let t0;
    const step = (t) => {
      t0 ??= t;
      const p = Math.min(1, (t - t0) / ms);
      set(p === 1 ? value : from + (value - from) * (1 - (1 - p) ** 4));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shown;
}

/** Writes how far the phone leans sideways to --tilt, in degrees, so liquid can stay level. Android only: iPhones ask permission. */
export function useTilt(ref) {
  useEffect(() => {
    if (calm()) return;
    let last = 0;
    const lean = (e) => {
      if (e.gamma === null || !ref.current) return;
      const next = Math.max(-14, Math.min(14, -e.gamma * 0.5));
      if (Math.abs(next - last) < 0.6) return;
      last = next;
      ref.current.style.setProperty("--tilt", `${next.toFixed(1)}deg`);
    };
    window.addEventListener("deviceorientation", lean);
    return () => window.removeEventListener("deviceorientation", lean);
  }, [ref]);
}

/**
 * Drag with a finger or mouse. axis "x" or "y"; onMove(px) while dragging, onEnd(px) on release (0 when cancelled).
 * A drag never counts as a tap on whatever is underneath.
 */
export function useDrag({ axis, onMove, onEnd }) {
  const drag = useRef(null);
  const from = (e) => (axis === "x" ? e.clientX - drag.current.x : e.clientY - drag.current.y);
  const end = (e, done) => {
    const d = drag.current;
    if (!d) return;
    const px = d.on && done ? from(e) : 0;
    drag.current = null;
    if (!d.on) return;
    const stop = (c) => { c.preventDefault(); c.stopPropagation(); };
    window.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 50);
    onEnd(px);
  };
  return {
    onPointerDown: (e) => { if (e.isPrimary && e.button === 0) drag.current = { x: e.clientX, y: e.clientY, on: false }; },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d) return;
      if (!d.on && Math.abs(from(e)) > 8) { d.on = true; e.currentTarget.setPointerCapture(e.pointerId); }
      if (d.on) onMove(from(e));
    },
    onPointerUp: (e) => end(e, true),
    onPointerCancel: (e) => end(e, false),
  };
}
