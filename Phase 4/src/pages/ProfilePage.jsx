import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Calculator, Camera, ChevronRight, History, Moon, Settings } from "lucide-react";
import { useStore } from "../store/StoreProvider";
import { Avatar } from "../components/Avatar";
import { Field, PageHeader, Sheet, Spinner, Stat, useToast } from "../components/ui";
import { achievements, streaks, summarize } from "../lib/training";
import { compact, volumeIn } from "../lib/units";

const Cropper = lazy(() => import("react-easy-crop"));
const LINKS = [["/history", History, "Workout history"], ["/exercises", BookOpen, "Exercise library"], ["/recovery", Moon, "Recovery"], ["/tools", Calculator, "Plate and max calculators"], ["/settings", Settings, "Settings"]];

export default function ProfilePage() {
  const { user, profile, saveProfile, workouts, unit, settings } = useStore();
  const toast = useToast();
  const [name, setName] = useState(null);
  const [photo, setPhoto] = useState(null);
  const volume = useMemo(() => workouts.reduce((s, w) => s + summarize(w).volume, 0), [workouts]);
  const earned = useMemo(() => achievements(workouts, settings.weeklyGoal).filter((b) => b.done).length, [workouts, settings.weeklyGoal]);
  const choose = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Choose an image file.", "bad");
    setPhoto(URL.createObjectURL(file));
  };
  const closePhoto = () => { URL.revokeObjectURL(photo); setPhoto(null); };
  return (
    <>
      <PageHeader title="Profile" back="/" />
      <section className="card flex items-center gap-4">
        <label className="relative cursor-pointer rounded-full focus-within:outline focus-within:outline-2 focus-within:outline-accenttext">
          <Avatar size={84} />
          <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-surface bg-accent text-onaccent"><Camera size={16} aria-hidden /></span>
          <input type="file" accept="image/*" className="sr-only" aria-label="Change photo" onChange={choose} />
        </label>
        <div className="min-w-0 flex-1">
          <h2 className="title truncate text-2xl">{profile.displayName || user.displayName || "Athlete"}</h2>
          <p className="truncate text-muted">{user.isGuest ? "Guest on this device" : user.email}</p>
          <button className="min-h-[44px] text-sm font-bold text-accenttext" onClick={() => setName(profile.displayName || user.displayName || "")}>Change name</button>
        </div>
      </section>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        <Stat label="Workouts" value={workouts.length} />
        <Stat label="Lifted" value={compact(volumeIn(volume, unit))} unit={unit} />
        <Stat label="Weeks on goal" value={streaks(workouts, settings.weeklyGoal).weeks} />
        <Stat label="Badges" value={earned} />
      </div>
      <nav className="mt-8 [&>a]:rounded-none [&>a]:border-t [&>a]:border-line [&>a]:px-0 [&>a]:py-4" aria-label="More">{LINKS.map(([to, Icon, text]) => <Link key={to} to={to} className="row"><Icon size={20} className="text-muted" aria-hidden /><span className="flex-1 font-semibold">{text}</span><ChevronRight size={18} className="text-muted" aria-hidden /></Link>)}</nav>
      {name !== null && (
        <Sheet title="Change name" onClose={() => setName(null)}>
          <form onSubmit={(e) => { e.preventDefault(); saveProfile({ displayName: name.trim() }); setName(null); }}><Field label="Name"><input className="field" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field><button className="btn-primary mt-4 w-full" disabled={!name.trim()}>Save</button></form>
        </Sheet>
      )}
      {photo && <Sheet title="Position your photo" onClose={closePhoto}><Suspense fallback={<Spinner />}><Crop src={photo} onDone={(photoURL) => { saveProfile({ photoURL }); closePhoto(); }} onError={() => toast("That image couldn't be read. Try another one.", "bad")} /></Suspense></Sheet>}
    </>
  );
}

function Crop({ src, onDone, onError }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState(null);
  const save = async () => {
    try {
      const img = Object.assign(new Image(), { src });
      await img.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 256 });
      canvas.getContext("2d").drawImage(img, area.x, area.y, area.width, area.height, 0, 0, 256, 256);
      onDone(canvas.toDataURL("image/jpeg", 0.85));
    } catch {
      onError();
    }
  };
  return (
    <>
      <div className="relative h-72 overflow-hidden rounded-2xl bg-bg"><Cropper image={src} crop={crop} zoom={zoom} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, px) => setArea(px)} /></div>
      <label className="mt-4 block text-sm font-semibold">Zoom<input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-2 w-full" style={{ accentColor: "rgb(var(--accent))" }} /></label>
      <button className="btn-primary mt-4 w-full" disabled={!area} onClick={save}>Save photo</button>
    </>
  );
}
