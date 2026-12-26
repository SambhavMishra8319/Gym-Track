import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PlateFace } from "./Barbell";

/* ---------- Toasts and confirmations ---------- */
const FeedbackContext = createContext(null);
export const useToast = () => useContext(FeedbackContext).toast;
/** const ok = await confirm({ title, body, action, danger }) */
export const useConfirm = () => useContext(FeedbackContext).confirm;

export function FeedbackProvider({ children }) {
  const [message, setMessage] = useState(null);
  const [question, setQuestion] = useState(null);
  const timer = useRef();
  const toast = useCallback((text, tone = "good") => {
    clearTimeout(timer.current);
    setMessage({ text, tone });
    timer.current = setTimeout(() => setMessage(null), tone === "bad" ? 6000 : 3000);
  }, []);
  const confirm = useCallback((options) => new Promise((resolve) => setQuestion({ ...options, resolve })), []);
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  const answer = (ok) => {
    question?.resolve(ok);
    setQuestion(null);
  };
  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4" style={{ top: "calc(var(--top) + 12px)" }}>
        {message && (
          <p className={`max-w-md rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ${message.tone === "bad" ? "bg-bad text-bg" : "bg-ink text-bg"}`}>{message.text}</p>
        )}
      </div>
      {question && (
        <Sheet title={question.title} onClose={() => answer(false)}>
          {question.body && <p className="text-muted">{question.body}</p>}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button className="btn-soft" onClick={() => answer(false)}>{question.cancel || "Cancel"}</button>
            <button className={question.danger ? "btn-bad" : "btn-primary"} onClick={() => answer(true)}>{question.action}</button>
          </div>
        </Sheet>
      )}
    </FeedbackContext.Provider>
  );
}

/** Bottom sheet on phones, centred dialog on larger screens. Native <dialog>: focus trap and Esc come free. */
export function Sheet({ title, onClose, children }) {
  const ref = useRef();
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    // The browser focuses the first button, the close button. Start on the sheet itself unless a field asked for it.
    if (document.activeElement?.getAttribute("aria-label") === "Close") el.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      tabIndex={-1}
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={id} className="title text-2xl">{title}</h2>
          <button className="icon-btn -mr-2" onClick={onClose} aria-label="Close"><X size={22} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* ---------- Small pieces ---------- */
/** `plate` floods the header with the section colour and rolls in a plate of that weight. */
export function PageHeader({ title, sub, back, plate, action, children }) {
  const navigate = useNavigate();
  if (plate) {
    return (
      <header className="flood flood-top mb-6 pb-7">
        <FloodBackground plate={plate} />
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <h1 className="display">{title}</h1>
          {action}
        </div>
        {sub && <p className="mt-3 max-w-[26ch] text-lg font-semibold leading-snug sm:max-w-none">{sub}</p>}
        {children}
      </header>
    );
  }
  return (
    <header className="mb-5 flex items-start gap-2">
      {back && (
        <button className="icon-btn -ml-2 -mt-1" aria-label="Back" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back, { replace: true }))}>
          <ArrowLeft size={22} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="title break-words text-[32px] sm:text-5xl">{title}</h1>
        {sub && <p className="mt-1.5 text-muted">{sub}</p>}
      </div>
      {children}
    </header>
  );
}

export const FloodBackground = ({ plate }) => (
  <div className="flood-bg flood-in" aria-hidden>{plate && <div className="plate-face"><PlateFace kg={plate} /></div>}</div>
);

export function Section({ title, action, children, className = "" }) {
  return (
    <section className={`mt-9 ${className}`}>
      <div className="mb-3 flex min-h-[32px] items-center justify-between gap-3">
        <h2 className="title text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export const Empty = ({ icon: Icon, title, body, children }) => (
  <div className="card flex flex-col items-center px-6 py-10 text-center">
    {Icon && <Icon size={32} className="mb-3 text-muted" aria-hidden />}
    <p className="text-lg font-bold">{title}</p>
    {body && <p className="mt-1 max-w-sm text-muted">{body}</p>}
    {children && <div className="mt-5">{children}</div>}
  </div>
);

export const Stat = ({ label, value, unit, note }) => (
  <div className="min-w-0 border-t-[3px] border-ink pt-2.5">
    <p className="num text-[40px] leading-none">
      {value}
      {unit && <span className="ml-1 text-lg text-muted">{unit}</span>}
    </p>
    <p className="mt-1.5 text-sm font-semibold leading-tight">{label}</p>
    {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
  </div>
);

/** A tile that fills from the bottom as the day's goal gets closer. */
export function Tank({ label, value, unit, note, now, max, fill, children, className = "" }) {
  const pct = max > 0 ? Math.min(100, (now / max) * 100) : 0;
  return (
    <section className={`tank ${className}`} aria-label={label}>
      <span className="tank-fill" style={{ height: `${pct}%`, background: `var(--tank-${fill})` }} aria-hidden />
      <h2 className="font-bold">{label}</h2>
      <p className="num mt-1 text-5xl leading-none">{value}<span className="text-xl"> {unit}</span></p>
      <p className="mt-1.5 text-sm">{note}</p>
      <div role="progressbar" aria-label={label} aria-valuenow={Math.round(now)} aria-valuemin={0} aria-valuemax={Math.round(max)} className="sr-only" />
      {children && <div className="mt-auto pt-3">{children}</div>}
    </section>
  );
}

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {(error || hint) && <span className={`mt-1.5 block text-sm ${error ? "text-bad" : "text-muted"}`}>{error || hint}</span>}
    </label>
  );
}

export function Choice({ options, value, onChange, label, className = "grid grid-cols-2 gap-2" }) {
  return (
    <div role="group" aria-label={label} className={className}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`min-h-[48px] rounded-xl border px-1 py-2 text-sm font-semibold transition ${value === id ? "border-accent bg-accent text-onaccent" : "border-line text-muted hover:text-ink"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 py-3 text-left">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? "bg-accent" : "bg-line"}`}>
        <span className={`absolute left-1 top-1 h-5 w-5 rounded-full transition-transform ${checked ? "translate-x-5 bg-onaccent" : "bg-muted"}`} />
      </span>
    </button>
  );
}

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="scroller mb-5" onKeyDown={(e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step) return;
      const next = (tabs.findIndex(([id]) => id === value) + step + tabs.length) % tabs.length;
      onChange(tabs[next][0]);
      e.currentTarget.children[next].focus();
    }}>
      {tabs.map(([id, text]) => (
        <button key={id} role="tab" aria-selected={value === id} tabIndex={value === id ? 0 : -1} className="chip" onClick={() => onChange(id)}>{text}</button>
      ))}
    </div>
  );
}

export function Meter({ value, max, color = "rgb(var(--accent))", label }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(max)} className="h-2.5 overflow-hidden rounded-[3px] bg-raised">
      <div className="h-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export const Spinner = ({ label = "Loading" }) => (
  <div className="flex min-h-[50vh] items-center justify-center" role="status">
    <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-line border-t-accent" />
    <span className="sr-only">{label}</span>
  </div>
);
