import { createFileRoute, Link } from "@tanstack/react-router";
import { Plane, Palette, Egg, RotateCw, Search } from "lucide-react";
import { TopBar } from "../components/app/TopBar";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useState, useEffect } from "react";

export const Route = createFileRoute("/_app/games/")({
  head: () => ({ meta: [{ title: "Games — NeonPlay" }] }),
  component: Games,
});

const categories = ["All", "Trending", "Crash", "Prediction", "Casino"];

function Games() {
  // Fetch settings to check game status
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings()
  });
  
  // Fetch user for daily free spin availability check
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

  const games = [
    { 
      to: "/games/aviator", 
      name: "Aviator", 
      active: !settings || settings.game_aviator_active === 1,
      renderIllustration: () => (
        <div className="absolute inset-0 w-full h-full overflow-hidden flex flex-col justify-between p-4 bg-neutral-950">
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
            style={{ backgroundImage: "url('/aviator_card.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          <span className="self-start rounded-full bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-rose-400 z-10">
            Crash
          </span>

          <div className="z-10">
            <h3 className="text-xs font-black tracking-tight text-white uppercase" style={{ fontFamily: "sans-serif" }}>Aviator</h3>
            <p className="text-[9px] font-bold text-rose-500/80 mt-0.5">Tap to play</p>
          </div>
        </div>
      )
    },
    { 
      to: "/games/chicken", 
      name: "Chicken Road", 
      active: !settings || settings.game_chicken_active === 1,
      renderIllustration: () => (
        <div className="absolute inset-0 w-full h-full overflow-hidden flex flex-col justify-between p-4 bg-neutral-950">
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
            style={{ backgroundImage: "url('/chicken_card.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          <span className="self-start rounded-full bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-yellow-500 z-10">
            Crash
          </span>

          <div className="z-10">
            <h3 className="text-xs font-black tracking-tight text-white uppercase">Chicken Road</h3>
            <p className="text-[9px] font-bold text-yellow-500 mt-0.5">Tap to play</p>
          </div>
        </div>
      )
    },
    { 
      to: "/games/color", 
      name: "Color Prediction", 
      active: !settings || settings.game_color_active === 1,
      renderIllustration: () => (
        <div className="absolute inset-0 w-full h-full overflow-hidden flex flex-col justify-between p-4 bg-neutral-950">
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
            style={{ backgroundImage: "url('/color_card.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          <span className="self-start rounded-full bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-violet-400 z-10">
            Prediction
          </span>

          <div className="z-10">
            <h3 className="text-xs font-black tracking-tight text-white uppercase">Color Predict</h3>
            <p className="text-[9px] font-bold text-violet-400 mt-0.5">Tap to play</p>
          </div>
        </div>
      )
    },
    { 
      to: "/games/wheel", 
      name: "Wheel Spin", 
      active: !settings || settings.game_wheel_active === 1,
      isHighlighted: freeSpinAvailable,
      renderIllustration: () => (
        <div className={`absolute inset-0 w-full h-full overflow-hidden flex flex-col justify-between p-4 bg-neutral-950 transition-all duration-300 ${
          freeSpinAvailable 
            ? "ring-2 ring-amber-500/60 shadow-[inset_0_0_20px_rgba(245,158,11,0.4)] animate-pulse-slow" 
            : ""
        }`}>
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
            style={{ backgroundImage: "url('/wheel_card.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          <span className={`self-start rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider z-10 transition-all ${
            freeSpinAvailable 
              ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white animate-bounce-slow shadow-lg shadow-orange-500/30" 
              : "bg-amber-500/10 border border-amber-500/20 text-amber-500"
          }`}>
            {freeSpinAvailable ? "✨ Free Spin Ready" : "Daily Draw"}
          </span>

          <div className="z-10">
            <h3 className="text-xs font-black tracking-tight text-white uppercase">Lucky Wheel</h3>
            <p className={`text-[9px] font-bold mt-0.5 ${freeSpinAvailable ? "text-amber-400 animate-pulse" : "text-amber-500"}`}>
              {freeSpinAvailable ? "Claim Free Draw! →" : "Tap to play"}
            </p>
          </div>
        </div>
      )
    }
  ].filter(g => g.active);

  return (
    <>
      <TopBar />
      <main className="space-y-5 px-4 pb-8">
        <div className="glass flex items-center gap-2 rounded-2xl px-4 py-3">
          <Search size={16} className="text-muted-foreground" />
          <input className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" placeholder="Search games…" />
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {categories.map((c, i) => (
            <button
              key={c}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${
                i === 0 ? "gradient-primary text-primary-foreground" : "glass text-muted-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {games.map(({ to, name, renderIllustration, isHighlighted }) => (
            <Link 
              key={name} 
              to={to} 
              className={`relative overflow-hidden rounded-3xl aspect-[3/4] border shadow-lg group hover:scale-[1.02] transition duration-300 ${
                isHighlighted 
                  ? "border-amber-500/50 ring-1 ring-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.25)]" 
                  : "border-white/5"
              }`}
            >
              {renderIllustration()}
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
