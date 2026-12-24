import { useState } from "react";
import { Link } from "react-router-dom";
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from "firebase/auth";
import { Eye, EyeOff } from "lucide-react";
import { auth, googleProvider, isConfigured } from "../firebase/config";
import { Field } from "../components/ui";
import { LoadedBarbell } from "../components/Barbell";
import { APP } from "../config/app";
import { isNative } from "../native";
import { authMessage } from "../lib/authErrors";
import { hasGuestData } from "../store/backends";

export default function AuthForm({ mode, onGuest }) {
  const signup = mode === "signup";
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError(""); };
  const run = async (job) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await job();
    } catch (err) {
      setError(authMessage(err));
    }
    setBusy(false);
  };
  const submit = (e) => {
    e.preventDefault();
    if (signup && f.password.length < 8) return setError("Use at least 8 characters for your password.");
    run(async () => {
      if (!signup) return signInWithEmailAndPassword(auth, f.email.trim(), f.password);
      const { user } = await createUserWithEmailAndPassword(auth, f.email.trim(), f.password);
      if (f.name.trim()) await updateProfile(user, { displayName: f.name.trim() });
      sendEmailVerification(user).catch((err) => console.warn("Confirmation email not sent:", err)); // can be resent in Settings
    });
  };
  const reset = () => {
    if (!f.email.trim()) return setError("Enter your email above, then tap “Forgot password”.");
    run(async () => {
      await sendPasswordResetEmail(auth, f.email.trim());
      setNote(`If ${f.email.trim()} has an account, a reset link is on its way.`);
    });
  };
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10" style={{ paddingTop: "calc(var(--top) + 24px)" }}>
      <LoadedBarbell plates={[25, 20, 10]} unit="kg" />
      <h1 className="title mt-7 text-4xl">{APP.name}</h1>
      <p className="mt-2 text-lg text-muted">{APP.tagline}</p>
      {!isConfigured ? <p className="card mt-7 text-muted">Accounts aren't set up in this build. You can still use the app on this device.</p> : (
        <>
          <form className="mt-7 space-y-4" onSubmit={submit}>
            {hasGuestData() && <p className="rounded-2xl bg-raised px-4 py-3 text-sm">What was logged on this device as a guest will move into {signup ? "your new account" : "the account you log in to"}.</p>}
            {signup && <Field label="Name"><input className="field" autoComplete="name" maxLength={60} value={f.name} onChange={set("name")} /></Field>}
            <Field label="Email"><input className="field" type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></Field>
            <div>
              <Field label="Password" hint={signup ? "At least 8 characters" : undefined}>
                <span className="relative block"><input className="field !pr-12" type={show ? "text" : "password"} required autoComplete={signup ? "new-password" : "current-password"} value={f.password} onChange={set("password")} />
                  <button type="button" className="icon-btn absolute right-0.5 top-0.5" aria-label={show ? "Hide password" : "Show password"} onClick={(e) => { e.preventDefault(); setShow(!show); }}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
              </Field>
              {!signup && <button type="button" className="min-h-[44px] text-sm font-semibold text-muted hover:text-ink" onClick={reset} disabled={busy}>Forgot password</button>}
            </div>
            {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
            {note && <p role="status" className="text-sm font-semibold text-good">{note}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? "One moment…" : signup ? "Create account" : "Log in"}</button>
          </form>
          {/* Google blocks its sign-in page inside app WebViews, so this is web only. */}
          {isNative && !signup && <p className="mt-3 text-sm text-muted">Joined with Google on the web? Tap “Forgot password” to set one for the app.</p>}
          {!isNative && <button className="btn-soft mt-3 w-full" disabled={busy} onClick={() => run(() => signInWithPopup(auth, googleProvider))}>Continue with Google</button>}
        </>
      )}
      <button className={`${isConfigured ? "btn-soft" : "btn-primary"} mt-3 w-full`} onClick={onGuest}>Try it without an account</button>
      {isConfigured && <p className="mt-5 text-center text-muted">{signup ? "Already have an account? " : "New here? "}<Link className="font-bold text-accenttext" to={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link></p>}
      <p className="mt-5 text-center text-sm text-muted">By continuing you agree to the <Link className="underline" to="/terms">terms</Link> and <Link className="underline" to="/privacy">privacy policy</Link>.</p>
    </main>
  );
}
