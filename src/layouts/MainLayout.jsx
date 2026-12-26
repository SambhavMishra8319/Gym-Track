import { useEffect, useLayoutEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BookOpen, Calculator, ClipboardList, Dumbbell, History, Home, LineChart, Moon, Play, Settings, Utensils } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { useSession } from "../store/SessionProvider";
import { APP } from "../config/app";
import { setSection } from "../lib/look";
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
  <NavLink to={to} end={to === "/"} className={({ isActive }) => `flex min-h-[44px] items-center gap-3 rounded-xl px-3 font-semibold transition ${isActive ? "bg-accent text-onaccent" : "text-muted hover:text-ink"}`}>
    <Icon size={20} aria-hidden /> {text}
  </NavLink>
);
// The tab bar is a barbell: the section you are in is the plate that's loaded on it, and it slides along to the next one.
const SLOTS = ["/", "/templates", "/add", "/diet", "/progress"];
const TabLink = ({ item: [to, Icon, text] }) => (
  <NavLink to={to} end={to === "/"} className={({ isActive }) => `relative mx-0.5 flex h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-bold transition-transform duration-200 active:scale-95 ${isActive ? "-translate-y-3 text-onaccent" : "text-muted"}`}>
    <Icon size={22} aria-hidden /> {text}
  </NavLink>
);

export default function MainLayout({ children }) {
  const { failed, profile } = useStore();
  const { draft, rest } = useSession();
  const { pathname } = useLocation();
  const main = useRef();
  const slot = SLOTS.indexOf(pathname);
  // Pages come in from the side their tab is on.
  const move = useRef({ slot, pathname, from: "" });
  if (move.current.pathname !== pathname) {
    const was = move.current.slot;
    move.current = { slot, pathname, from: slot < 0 || was < 0 ? "" : slot > was ? "page-right" : "page-left" };
  }
  const training = pathname === "/add";
  const focusMode = training && draft; // no tab bar while lifting: fewer mis-taps, more room

  useLayoutEffect(() => {
    setSection(pathname);
    return () => setSection("");
  }, [pathname]);
  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="overflow-x-clip lg:pl-60">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-3 focus:text-onaccent">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-60 flex-col gap-1 border-r border-line bg-bg p-4 lg:flex">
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
        <div key={pathname} className={move.current.from || "page-in"}>{children}</div>
      </main>

      {!training && (draft || rest) && (
        <div className="fixed inset-x-0 z-30 px-3 lg:bottom-4 lg:left-60" style={{ bottom: "calc(var(--bottom) + 82px)" }}>
          <Link to="/add" className="mx-auto flex min-h-[52px] max-w-lg items-center gap-3 rounded-2xl bg-accent px-4 font-bold text-onaccent shadow-xl">
            <Dumbbell size={20} aria-hidden />
            <span className="truncate">{draft?.name || "Workout"} in progress</span>
            <span className="ml-auto shrink-0">Resume</span>
          </Link>
        </div>
      )}
      <RestBar />

      {!focusMode && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 bg-surface lg:hidden" style={{ paddingBottom: "var(--bottom)" }}>
          <span className="absolute inset-x-0 -top-1.5 h-1.5 bg-[#98a2b0]" aria-hidden />
          <div className="relative mx-auto grid h-[70px] max-w-md grid-cols-5 items-center px-2">
            <span className="absolute inset-y-0 left-2 flex items-center transition-transform duration-[380ms] ease-[cubic-bezier(0.25,1.25,0.4,1)]" style={{ width: "calc((100% - 16px) / 5)", transform: `translateX(${Math.max(0, slot) * 100}%)` }} aria-hidden>
              <span className={`mx-0.5 h-[60px] flex-1 rounded-2xl bg-accent transition duration-200 ${slot < 0 || slot === 2 ? "scale-y-0" : "-translate-y-3"}`} />
            </span>
            {NAV.slice(0, 2).map((item) => <TabLink key={item[0]} item={item} />)}
            <Link to="/add" aria-label={draft ? "Resume workout" : "Start workout"} className="relative mx-auto flex h-[60px] w-[60px] -translate-y-3 items-center justify-center rounded-full bg-ink text-bg transition active:scale-90">
              <span className="absolute inset-1.5 rounded-full border-2 border-bg/30" aria-hidden />
              <Play size={24} fill="currentColor" className="ml-0.5" aria-hidden />
            </Link>
            {NAV.slice(2).map((item) => <TabLink key={item[0]} item={item} />)}
          </div>
        </nav>
      )}
    </div>
  );
}
