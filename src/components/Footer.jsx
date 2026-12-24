// // import React, { useState } from "react";
// // import { Link, useLocation, useNavigate } from "react-router-dom";
// // import { Home, BarChart2, User, FolderOpen, PlusCircle } from "lucide-react";

// // export default function Footer() {
// //   const location = useLocation();
// //   const navigate = useNavigate();
// //   const [pressed, setPressed] = useState(false);

// //   const navItems = [
// //     { to: "/", icon: Home, label: "Home" },
// //     { to: "/analytics", icon: BarChart2, label: "Stats" },
// //     { to: "/templates", icon: FolderOpen, label: "Plans" },
// //     { to: "/profile", icon: User, label: "Profile" },
// //   ];

// //   const handleAddPress = () => {
// //     setPressed(true);
// //     navigator.vibrate?.([20, 10, 20]);
// //     navigate("/add");
// //     setTimeout(() => setPressed(false), 150);
// //   };

// //   const renderItem = ({ to, icon: Icon, label }) => {
// //     const active = location.pathname === to;

// //     return (
// //       <li key={to} className="relative">
// //         <Link
// //           to={to}
// //           aria-current={active ? "page" : undefined}
// //           className={`flex h-full flex-col items-center justify-center rounded-2xl p-1.5 transition-all duration-200 active:scale-95 ${
// //             active
// //               ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
// //               : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
// //           }`}
// //         >
// //           <Icon size={active ? 25 : 23} strokeWidth={active ? 2.8 : 2.2} />

// //           <span
// //             className={`mt-1 text-[10px] font-bold leading-none tracking-tight ${
// //               active
// //                 ? "text-white"
// //                 : "text-slate-600 dark:text-slate-300"
// //             }`}
// //           >
// //             {label}
// //           </span>
// //         </Link>
// //       </li>
// //     );
// //   };

// //   return (
// //     // <nav
// //     //   className="fixed bottom-0 left-0 z-50 h-[5.25rem] w-full border-t border-slate-200 bg-white/95 shadow-[0_-12px_40px_rgba(15,23,42,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/95 md:hidden"
// //     <nav
// //   className="
// //   fixed bottom-0 left-0 z-50
// //   h-[5.25rem] w-full
// //   border-t border-white/20
// //   bg-white/70
// //   dark:bg-slate-950/70
// //   backdrop-blur-3xl
// //   shadow-[0_-10px_30px_rgba(0,0,0,0.15)]
// //   md:hidden
// // "
// //       role="navigation"
// //       aria-label="Primary navigation"
// //     >
// //       <div className="relative h-full">
// //         <ul className="mx-auto grid h-full max-w-sm grid-cols-5 px-2 pb-2 pt-2">
// //           {navItems.slice(0, 2).map(renderItem)}

// //           <li className="relative z-10 flex items-center justify-center">
// //             <div className="absolute h-20 w-20 rounded-full bg-blue-500/25 blur-2xl" />

// //             <button
// //               onClick={handleAddPress}
// //               onMouseDown={() => setPressed(true)}
// //               onMouseUp={() => setPressed(false)}
// //               onTouchStart={() => setPressed(true)}
// //               onTouchEnd={() => setPressed(false)}
// //               className={`relative flex h-16 w-16 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-blue-600 via-blue-700 to-violet-600 text-white shadow-2xl shadow-blue-600/35 transition-all duration-200 dark:border-slate-900 ${
// //                 pressed ? "scale-95 rotate-6" : "-translate-y-4"
// //               }`}
// //               aria-label="Add new workout"
// //             >
// //               <PlusCircle size={30} strokeWidth={3} />
// //             </button>
// //           </li>

// //           {navItems.slice(2).map(renderItem)}
// //         </ul>

// //         <div className="absolute bottom-1 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-slate-300 dark:bg-white/40" />
// //       </div>
// //     </nav>
// //   );
// // }
// import React, { useState } from "react";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import { Home, BarChart2, User, FolderOpen, PlusCircle } from "lucide-react";

// export default function Footer() {
//   const location = useLocation();
//   const navigate = useNavigate();
//   const [pressed, setPressed] = useState(false);

//   const navItems = [
//     { to: "/", icon: Home, label: "Home" },
//     { to: "/analytics", icon: BarChart2, label: "Stats" },
//     { to: "/templates", icon: FolderOpen, label: "Plans" },
//     { to: "/profile", icon: User, label: "Profile" },
//   ];

//   const handleAddPress = () => {
//     setPressed(true);
//     navigator.vibrate?.([20, 10, 20]);
//     navigate("/add");
//     setTimeout(() => setPressed(false), 150);
//   };

//   const renderItem = ({ to, icon: Icon, label }) => {
//     const active = location.pathname === to;

//     return (
//       <li key={to} className="relative">
//         <Link
//           to={to}
//           aria-current={active ? "page" : undefined}
//           className={`flex h-full flex-col items-center justify-center rounded-2xl p-1.5 transition-all duration-200 active:scale-95 ${
//             active
//               ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
//               : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
//           }`}
//         >
//           <Icon size={active ? 25 : 23} strokeWidth={active ? 2.8 : 2.2} />

//           <span
//             className={`mt-1 text-[10px] font-bold leading-none tracking-tight ${
//               active
//                 ? "text-white"
//                 : "text-slate-600 dark:text-slate-300"
//             }`}
//           >
//             {label}
//           </span>
//         </Link>
//       </li>
//     );
//   };

//   return (
//     // <nav
//     //   className="fixed bottom-0 left-0 z-50 h-[5.25rem] w-full border-t border-slate-200 bg-white/95 shadow-[0_-12px_40px_rgba(15,23,42,0.12)] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/95 md:hidden"
//     <nav
//   className="
//   fixed bottom-0 left-0 z-50
//   h-[5.25rem] w-full
//   border-t border-white/20
//   bg-white/70
//   dark:bg-slate-950/70
//   backdrop-blur-3xl
//   shadow-[0_-10px_30px_rgba(0,0,0,0.15)]
//   md:hidden
// "
//       role="navigation"
//       aria-label="Primary navigation"
//     >
//       <div className="relative h-full">
//         <ul className="mx-auto grid h-full max-w-sm grid-cols-5 px-2 pb-2 pt-2">
//           {navItems.slice(0, 2).map(renderItem)}

//           <li className="relative z-10 flex items-center justify-center">
//             <div className="absolute h-20 w-20 rounded-full bg-blue-500/25 blur-2xl" />

//             <button
//               onClick={handleAddPress}
//               onMouseDown={() => setPressed(true)}
//               onMouseUp={() => setPressed(false)}
//               onTouchStart={() => setPressed(true)}
//               onTouchEnd={() => setPressed(false)}
//               className={`relative flex h-16 w-16 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-blue-600 via-blue-700 to-violet-600 text-white shadow-2xl shadow-blue-600/35 transition-all duration-200 dark:border-slate-900 ${
//                 pressed ? "scale-95 rotate-6" : "-translate-y-4"
//               }`}
//               aria-label="Add new workout"
//             >
//               <PlusCircle size={30} strokeWidth={3} />
//             </button>
//           </li>

//           {navItems.slice(2).map(renderItem)}
//         </ul>

//         <div className="absolute bottom-1 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-slate-300 dark:bg-white/40" />
//       </div>
//     </nav>
//   );
// }
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  BarChart2,
  User,
  Utensils,
  PlusCircle,
} from "lucide-react";

export default function Footer() {
  const location = useLocation();
  const navigate = useNavigate();
  const [pressed, setPressed] = useState(false);

  const navItems = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/analytics", icon: BarChart2, label: "Stats" },
    { to: "/diet", icon: Utensils, label: "Diet" },
    { to: "/profile", icon: User, label: "Profile" },
  ];

  const handleAddPress = () => {
    setPressed(true);
    navigator.vibrate?.([20, 10, 20]);
    navigate("/add");
    setTimeout(() => setPressed(false), 150);
  };

  const renderItem = ({ to, icon: Icon, label }) => {
    const active = location.pathname === to;

    return (
      <li key={to} className="relative">
        <Link
          to={to}
          aria-current={active ? "page" : undefined}
          className={`flex h-full flex-col items-center justify-center rounded-2xl p-1.5 transition-all duration-200 active:scale-95 ${
            active
              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
          }`}
        >
          <Icon size={active ? 25 : 23} strokeWidth={active ? 2.8 : 2.2} />

          <span
            className={`mt-1 text-[10px] font-bold leading-none tracking-tight ${
              active ? "text-white" : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {label}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <nav
      className="
        fixed bottom-0 left-0 z-50
        h-[5.25rem] w-full
        border-t border-white/20
        bg-white/70
        dark:bg-slate-950/70
        backdrop-blur-3xl
        shadow-[0_-10px_30px_rgba(0,0,0,0.15)]
        md:hidden
      "
      role="navigation"
      aria-label="Primary navigation"
    >
      <div className="relative h-full">
        <ul className="mx-auto grid h-full max-w-sm grid-cols-5 px-2 pb-2 pt-2">
          {navItems.slice(0, 2).map(renderItem)}

          <li className="relative z-10 flex items-center justify-center">
            <div className="absolute h-20 w-20 rounded-full bg-blue-500/25 blur-2xl" />

            <button
              onClick={handleAddPress}
              onMouseDown={() => setPressed(true)}
              onMouseUp={() => setPressed(false)}
              onTouchStart={() => setPressed(true)}
              onTouchEnd={() => setPressed(false)}
              className={`relative flex h-16 w-16 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-blue-600 via-blue-700 to-violet-600 text-white shadow-2xl shadow-blue-600/35 transition-all duration-200 dark:border-slate-900 ${
                pressed ? "scale-95 rotate-6" : "-translate-y-4"
              }`}
              aria-label="Add new workout"
            >
              <PlusCircle size={30} strokeWidth={3} />
            </button>
          </li>

          {navItems.slice(2).map(renderItem)}
        </ul>

        <div className="absolute bottom-1 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-slate-300 dark:bg-white/40" />
      </div>
    </nav>
  );
}