import { useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BookOpen, Calculator, ClipboardList, Dumbbell, History, Home, LineChart, Moon, Play, Settings, Utensils } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { APP } from "../config/app";
import { Avatar } from "../components/Avatar";
import { RestBar } from "../components/RestBar";

const NAV = [
  ["/", Home, "Home"],
  ["/templates", ClipboardList, "Plans"],
  ["/diet", Utensils, "Food"],
  ["/progress", LineChart, "Progress"],
];
const MORE = [
  ["/history", History, "History"],
  ["/exercises", BookOpen, "Exercises"],
  ["/recovery", Moon, "Recovery"],
  ["/tools", Calculator, "Tools"],
  ["/settings", Settings, "Settings"],
];

const SideLink = ({ item: [to, Icon, text] }) => (
  <NavLink to={to} end={to === "/"} className={({ isActive }) => `flex min-h-[44px] items-center gap-3 rounded-xl px-3 font-semibold transition ${isActive ? "bg-raised text-ink" : "text-muted hover:text-ink"}`}>
    <Icon size={20} aria-hidden /> {text}
  </NavLink>
);
const TabLink = ({ item: [to, Icon, text] }) => (
  <NavLink to={to} end={to === "/"} className={({ isActive }) => `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold ${isActive ? "text-accenttext" : "text-muted"}`}>
    <Icon size={22} aria-hidden /> {text}
  </NavLink>
);

export default function MainLayout({ children }) {
  const { failed, profile } = useStore();
  const { draft, rest } = useSession();
  const { pathname } = useLocation();
  const main = useRef();
  const training = pathname === "/add";
  const focusMode = training && draft; // no tab bar while lifting: fewer mis-taps, more room

  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="lg:pl-60">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-3 focus:text-onaccent">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-1 border-r border-line p-4 lg:flex">
        <Link to="/" className="mb-5 flex items-center gap-3 px-2 pt-2">
          <img src="/icon-mark.svg" alt="" className="h-9 w-9" />
          <span className="title text-xl">{APP.name}</span>
        </Link>
        <Link to="/add" className="btn-primary mb-4">{draft ? "Resume workout" : "Start workout"}</Link>
        {[...NAV, ...MORE].map((item) => <SideLink key={item[0]} item={item} />)}
        <Link to="/profile" className="mt-auto flex items-center gap-3 rounded-xl p-2 hover:bg-raised">
          <Avatar size={36} />
          <span className="truncate font-semibold">{profile.displayName || "Your profile"}</span>
        </Link>
      </aside>

      <main id="main" ref={main} tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 sm:px-6" style={{ paddingTop: "calc(var(--top) + 20px)", paddingBottom: focusMode ? "calc(var(--bottom) + 110px)" : "calc(var(--bottom) + 150px)" }}>
        {failed && <p role="alert" className="mb-4 rounded-2xl bg-bad/15 px-4 py-3 text-sm text-bad">Some of your data couldn't be loaded. Check your connection, then reopen the app.</p>}
        <div key={pathname} className="page-in">{children}</div>
      </main>

      {!training && (draft || rest) && (
        <div className="fixed inset-x-0 z-30 px-3 lg:bottom-4 lg:left-60" style={{ bottom: "calc(var(--bottom) + 72px)" }}>
          <Link to="/add" className="mx-auto flex min-h-[52px] max-w-lg items-center gap-3 rounded-2xl bg-accent px-4 font-bold text-onaccent shadow-xl">
            <Dumbbell size={20} aria-hidden />
            <span className="truncate">{draft?.name || "Workout"} in progress</span>
            <span className="ml-auto shrink-0">Resume</span>
          </Link>
        </div>
      )}
      <RestBar />

      {!focusMode && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface lg:hidden" style={{ paddingBottom: "var(--bottom)" }}>
          <div className="mx-auto grid max-w-md grid-cols-5 items-center">
            {NAV.slice(0, 2).map((item) => <TabLink key={item[0]} item={item} />)}
            <Link to="/add" aria-label={draft ? "Resume workout" : "Start workout"} className="mx-auto flex h-12 w-14 items-center justify-center rounded-2xl bg-accent text-onaccent active:scale-95">
              <Play size={22} fill="currentColor" aria-hidden />
            </Link>
            {NAV.slice(2).map((item) => <TabLink key={item[0]} item={item} />)}
          </div>
        </nav>
      )}
    </div>
  );
}
