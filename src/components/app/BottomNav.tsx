import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Gamepad2, History, User } from "lucide-react";
import { type ReactNode, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";

const items = [
  { to: "/home", label: "Home", Icon: Home },
  { to: "/games", label: "Games", Icon: Gamepad2 },
  { to: "/games/wheel", label: "Get 500", isCentral: true },
  { to: "/history", label: "Activity", Icon: History },
  { to: "/profile", label: "Account", Icon: User },
] as const;

export function FloatingWheel() {
  return (
    <Link 
      to="/games/wheel" 
      className="fixed right-4 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 p-0.5 shadow-[0_4px_20px_rgba(245,158,11,0.5)] border border-amber-300/30 hover:scale-110 active:scale-95 transition-all duration-300 animate-bounce-slow"
    >
      <div className="relative h-full w-full rounded-full bg-neutral-900 overflow-hidden flex items-center justify-center">
        {/* Colorful Wheel Sectors */}
        <div className="absolute inset-0 rounded-full border-4 border-amber-400/80 animate-spin-slow opacity-90" 
             style={{ backgroundImage: "conic-gradient(#ff4c5a 0deg 45deg, #2483ff 45deg 90deg, #ffbe1a 90deg 135deg, #ae52f2 135deg 180deg, #ff4c5a 180deg 225deg, #2483ff 225deg 270deg, #ffbe1a 270deg 315deg, #ae52f2 315deg 360deg)" }}
        />
        {/* Center Golden Pin */}
        <div className="absolute h-4 w-4 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 border border-white/25 shadow-md flex items-center justify-center z-10">
          <span className="text-[7px] font-black text-amber-955 uppercase tracking-tighter">GO</span>
        </div>
      </div>
    </Link>
  );
}

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Check if daily spin is available
  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser(),
    enabled: typeof window !== "undefined"
  });

  const [freeSpinAvailable, setFreeSpinAvailable] = useState(false);

  useEffect(() => {
    if (user) {
      const todayDate = new Date().toISOString().split("T")[0];
      const spunToday = localStorage.getItem(`wheel_spun_${user.id}_${todayDate}`) === "true";
      setFreeSpinAvailable(!spunToday);
    }
  }, [user]);

  return (
    <nav className="fixed bottom-0 left-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 px-3 pb-3">
      <div className="glass-strong flex items-center justify-around rounded-3xl px-2 py-1 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.6)]">
        {items.map((item) => {
          if ('isCentral' in item && item.isCentral) {
            return (
              <Link
                key={item.to}
                to={item.to}
                className="relative -top-5 flex flex-col items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95"
                style={{ zIndex: 60 }}
              >
                {/* Large 3D-looking roulette wheel */}
                <div className={`relative h-14 w-14 rounded-full bg-gradient-to-b from-yellow-300 via-amber-500 to-yellow-600 p-0.5 shadow-[0_6px_20px_rgba(245,158,11,0.6)] border border-amber-300/30 ${freeSpinAvailable ? "ring-2 ring-amber-400" : ""}`}>
                  <div className="relative h-full w-full rounded-full bg-neutral-950 overflow-hidden flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-amber-400/80 animate-spin-slow opacity-95" 
                         style={{ backgroundImage: "conic-gradient(#ff4c5a 0deg 45deg, #2483ff 45deg 90deg, #ffbe1a 90deg 135deg, #ae52f2 135deg 180deg, #ff4c5a 180deg 225deg, #2483ff 225deg 270deg, #ffbe1a 270deg 315deg, #ae52f2 315deg 360deg)" }}
                    />
                    <div className="absolute h-5 w-5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 border border-white/20 shadow-md flex items-center justify-center z-10">
                      <span className="text-[8px] font-black text-amber-950 uppercase tracking-tighter">GO</span>
                    </div>
                  </div>
                </div>
                <span className={`text-[10px] font-black text-amber-400 mt-0.5 uppercase tracking-wide ${freeSpinAvailable ? "animate-pulse-slow text-amber-300" : ""}`}>
                  {item.label}
                </span>
              </Link>
            );
          }

          const active = pathname === item.to || pathname.startsWith(item.to + "/");
          const Icon = item.Icon;

          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all relative"
            >
              <div
                className={`grid h-9 w-9 place-items-center rounded-xl transition-all relative ${
                  active
                    ? "gradient-primary text-primary-foreground animate-pulse-glow"
                    : "text-muted-foreground group-hover:text-foreground"
                }`}
              >
                <Icon size={18} strokeWidth={2.2} />
              </div>
              <span className={`text-[10px] font-semibold tracking-wide ${active ? "text-foreground" : "text-muted-foreground"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isWheelPage = pathname === "/games/wheel";

  return (
    <div className="app-shell">
      {children}
      {!isWheelPage && <FloatingWheel />}
      <BottomNav />
    </div>
  );
}
