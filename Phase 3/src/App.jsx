import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { CloudOff } from "lucide-react";
import { auth } from "./firebase/config";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import { StoreProvider, useStore } from "./store/StoreProvider";
import { SessionProvider } from "./store/SessionProvider";
import { Spinner } from "./components/ui";
import { hideSplash, onBackButton, restoreReminders, syncStatusBar } from "./native";
import { logOut } from "./store/account";

const page = (load) => lazy(load);
const Login = page(() => import("./pages/Login"));
const Signup = page(() => import("./pages/Signup"));
const Onboarding = page(() => import("./pages/Onboarding"));
const AddWorkout = page(() => import("./pages/AddWorkout"));
const HistoryPage = page(() => import("./pages/History"));
const WorkoutDetail = page(() => import("./pages/WorkoutDetail"));
const Templates = page(() => import("./pages/Templates"));
const Exercises = page(() => import("./pages/Exercises"));
const ExerciseDetail = page(() => import("./pages/ExerciseDetail"));
const DietTracker = page(() => import("./pages/DietTracker"));
const Progress = page(() => import("./pages/Progress"));
const Recovery = page(() => import("./pages/MindTracker"));
const Tools = page(() => import("./pages/Tools"));
const SettingsPage = page(() => import("./pages/SettingsPage"));
const ProfilePage = page(() => import("./pages/ProfilePage"));
const Legal = page(() => import("./pages/Legal"));

export const GUEST_FLAG = "gymtrack:guest";
const GUEST = { uid: "guest", isGuest: true };

function applyTheme(choice) {
  const theme = choice === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : choice === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f0f2f5" : "#0e1116");
  syncStatusBar(theme);
}

/** A new phone with no signal has nothing to show yet. Saying so beats showing an empty account. */
function Connecting({ failed }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);
  if (!slow && !failed) return <Spinner label="Loading your training" />;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5 text-center">
      <CloudOff size={36} className="mx-auto mb-4 text-muted" aria-hidden />
      <h1 className="title text-2xl">Can't reach your account</h1>
      <p className="mt-2 text-muted">Your training is safe. This device needs a connection once to load it, and works offline after that.</p>
      <button className="btn-primary mt-6" onClick={() => window.location.reload()}>Try again</button>
      <button className="btn-soft mt-2" onClick={logOut}>Log out</button>
    </main>
  );
}

function SignedIn({ onExitGuest }) {
  const { ready, settings, workouts, synced, failed } = useStore();
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("gymtrack:theme", settings.theme);
    applyTheme(settings.theme);
    const mq = matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyTheme(settings.theme);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [ready, settings.theme]);

  useEffect(() => {
    if (ready) restoreReminders(settings.reminderDays, settings.reminderTime || "18:00");
    // Once per launch; Settings schedules any later change itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!ready) return <Spinner label="Loading your training" />;
  // People who already have workouts from version 1 skip the introduction.
  if (!settings.onboarded && !workouts.length) return synced ? <Onboarding /> : <Connecting failed={failed} />;
  return (
    <SessionProvider>
      <MainLayout>
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/add" element={<AddWorkout />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/history/:id" element={<WorkoutDetail />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/exercises" element={<Exercises />} />
            <Route path="/exercises/:name" element={<ExerciseDetail />} />
            <Route path="/diet" element={<DietTracker />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/recovery" element={<Recovery />} />
            <Route path="/tools" element={<Tools />} />
            <Route path="/settings" element={<SettingsPage onExitGuest={onExitGuest} />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* Links from version 1 */}
            <Route path="/analytics" element={<Navigate to="/progress" replace />} />
            <Route path="/pr" element={<Navigate to="/progress?tab=records" replace />} />
            <Route path="/streaks" element={<Navigate to="/progress?tab=streaks" replace />} />
            <Route path="/achievements" element={<Navigate to="/progress?tab=streaks" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </MainLayout>
    </SessionProvider>
  );
}

export default function App() {
  const [account, setAccount] = useState(null);
  const [checking, setChecking] = useState(Boolean(auth));
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_FLAG) === "1");

  useEffect(() => {
    applyTheme(localStorage.getItem("gymtrack:theme") || "dark");
    // Back closes the open sheet first, like any native app.
    const stopBack = onBackButton(() => {
      const open = [...document.querySelectorAll("dialog[open]")].pop();
      open?.dispatchEvent(new Event("cancel", { cancelable: true }));
      return Boolean(open);
    });
    const stopAuth = auth
      ? onAuthStateChanged(auth, (u) => {
          setAccount(u);
          setChecking(false);
          if (u) {
            localStorage.removeItem(GUEST_FLAG);
            setGuest(false);
          }
        })
      : () => {};
    return () => {
      stopBack();
      stopAuth();
    };
  }, []);
  useEffect(() => {
    if (!checking) hideSplash();
  }, [checking]);

  const enterGuest = useCallback(() => {
    localStorage.setItem(GUEST_FLAG, "1");
    setGuest(true);
  }, []);
  // A full page load: changing the user and the address in one go can end on the wrong screen.
  const exitGuest = useCallback((to = "/login") => {
    localStorage.removeItem(GUEST_FLAG);
    window.location.assign(to);
  }, []);
  const user = useMemo(() => account || (guest ? GUEST : null), [account, guest]);

  if (checking) return <Spinner label={"Starting"} />;
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/privacy" element={<Legal doc="privacy" />} />
        <Route path="/terms" element={<Legal doc="terms" />} />
        <Route path="/delete-account" element={<Legal doc="deletion" />} />
        {!user && <Route path="/login" element={<Login onGuest={enterGuest} />} />}
        {!user && <Route path="/signup" element={<Signup onGuest={enterGuest} />} />}
        <Route
          path="*"
          element={
            user ? (
              <StoreProvider key={user.uid} user={user}>
                <SignedIn onExitGuest={exitGuest} />
              </StoreProvider>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Suspense>
  );
}
