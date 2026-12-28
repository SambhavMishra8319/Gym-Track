import { useStore } from "../store/StoreProvider";

// Initials are drawn locally. Version 1 sent the person's name to a third-party avatar service.
export function Avatar({ size = 40 }) {
  const { profile, user } = useStore();
  const url = profile.photoURL || user.photoURL;
  const name = profile.displayName || user.displayName || user.email || "Athlete";
  const initials = name.split(/[\s@._]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
  return url ? (
    <img src={url} alt="" referrerPolicy="no-referrer" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-raised font-bold text-accenttext" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</span>
  );
}
