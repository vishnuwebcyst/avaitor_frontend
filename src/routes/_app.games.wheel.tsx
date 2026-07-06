import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { RotateCw, ShieldAlert, Sparkles, Trophy } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, WheelSector } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/games/wheel")({
  head: () => ({ meta: [{ title: "Daily Wheel Spin — NeonPlay" }] }),
  component: WheelSpin,
});

const playBeep = (freq = 800, duration = 0.1) => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime); // Hz
    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime); // volume
    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.warn("Audio Context blocked or failed:", e);
  }
};

function WheelSpin() {
  const queryClient = useQueryClient();
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [dailyCompleted, setDailyCompleted] = useState(false);
  const [prizeName, setPrizeName] = useState<string | null>(null);
  const [winningSectorIndex, setWinningSectorIndex] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [showConfetti, setShowConfetti] = useState(false);

  // Confetti Canvas Loop Hook
  useEffect(() => {
    if (!showConfetti) return;
    const canvas = document.getElementById("confetti-canvas") as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#ff007f", "#00f0ff", "#ffdd00", "#00ff66", "#9d00ff"];
    const particles = Array.from({ length: 120 }).map(() => ({
      x: canvas.width / 2,
      y: canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 15,
      vy: (Math.random() - 0.7) * 15 - 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      radius: Math.random() * 4 + 2,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 10
    }));

    let animationId: number;
    const update = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25; // gravity
        p.vx *= 0.98; // air resistance
        p.rotation += p.rotationSpeed;

        if (p.y < canvas.height && p.x > 0 && p.x < canvas.width) {
          alive = true;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
        ctx.restore();
      });

      if (alive) {
        animationId = requestAnimationFrame(update);
      } else {
        setShowConfetti(false);
      }
    };

    update();
    return () => cancelAnimationFrame(animationId);
  }, [showConfetti]);

  // Fetch dynamic sectors config from admin panel API
  const { data: sectors, isLoading: loadingConfig } = useQuery({
    queryKey: ["wheel_config"],
    queryFn: () => api.games.getWheelConfig()
  });

  // Fetch user profile to verify kyc and show balance
  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser()
  });

  // Check if daily spin has been completed from session/local storage or API check
  useEffect(() => {
    if (user) {
      // Check if user had a successful wheel transaction today
      const todayDate = new Date().toISOString().split("T")[0];
      const spunToday = localStorage.getItem(`wheel_spun_${user.id}_${todayDate}`) === "true";
      setDailyCompleted(spunToday);
    }
  }, [user]);

  // Countdown timer for next free spin (refresh at midnight)
  useEffect(() => {
    if (!dailyCompleted) return;

    const updateTimer = () => {
      const now = new Date();
      const tomorrow = new Date();
      tomorrow.setHours(24, 0, 0, 0); // Next midnight local time
      
      const diffMs = tomorrow.getTime() - now.getTime();
      if (diffMs <= 0) {
        setDailyCompleted(false);
        setTimeLeft("");
        return;
      }
      
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
      
      const formatted = [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(seconds).padStart(2, "0")
      ].join(":");
      
      setTimeLeft(formatted);
    };

    updateTimer();
    const intervalId = setInterval(updateTimer, 1000);
    return () => clearInterval(intervalId);
  }, [dailyCompleted]);

  const sectorsList = sectors || [];

  const handleSpin = async () => {
    if (spinning || dailyCompleted) return;
    setSpinning(true);
    setPrizeName(null);
    setWinningSectorIndex(null);
    setShowConfetti(false);

    try {
      // 1. Call API to get outcome calculated from admin defined probabilities
      const res = await api.games.spinWheel();

      const sectorIndex = res.sector_index;
      const sectorAngle = 45;
      const targetAngleCenter = 360 - (sectorIndex * sectorAngle + 22.5);
      
      const duration = 4500; // 4.5 seconds spin
      const startTime = performance.now();
      const startAngle = rotation % 360;
      const endAngle = startAngle + 2160 + targetAngleCenter; // 6 full rotations plus offset
      
      let lastSectorLine = Math.floor(startAngle / 45);

      const easeOutQuint = (x: number): number => {
        return 1 - Math.pow(1 - x, 5);
      };

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1.0, elapsed / duration);
        const easeProgress = easeOutQuint(progress);
        const currentAngle = startAngle + (endAngle - startAngle) * easeProgress;
        
        setRotation(currentAngle);
        
        // Tick sound when pointer crosses slice border
        const currentSectorLine = Math.floor((currentAngle + 22.5) / 45);
        if (currentSectorLine !== lastSectorLine) {
          // Play tick sound with pitch depending on sector
          const pitch = 650 + ((currentSectorLine) % 8) * 15;
          playBeep(pitch, 0.02);
          lastSectorLine = currentSectorLine;
        }

        if (progress < 1.0) {
          requestAnimationFrame(animate);
        } else {
          // Spin complete
          setSpinning(false);
          setWinningSectorIndex(sectorIndex);
          setPrizeName(res.label);
          
          if (res.reward_value > 0) {
            toast.success(`Congratulations! You won ${res.label}!`);
            setShowConfetti(true);
            // Play success victory chime
            playBeep(900, 0.2);
            setTimeout(() => playBeep(1100, 0.2), 120);
            setTimeout(() => playBeep(1300, 0.35), 240);
          } else {
            toast.info("Try again tomorrow!");
            playBeep(450, 0.35); // Sad tone
          }

          // Set daily spin limit state
          const todayDate = new Date().toISOString().split("T")[0];
          if (user) {
            localStorage.setItem(`wheel_spun_${user.id}_${todayDate}`, "true");
            setDailyCompleted(true);
          }

          // Invalidate React Query caches
          queryClient.invalidateQueries({ queryKey: ["auth_user"] });
          queryClient.invalidateQueries({ queryKey: ["transactions"] });
        }
      };

      requestAnimationFrame(animate);

    } catch (err: any) {
      setSpinning(false);
      toast.error(err.message || "Failed to spin the wheel. Note: You can spin only once a day!");
      if (err.message?.includes("already spun")) {
        setDailyCompleted(true);
        if (user) {
          const todayDate = new Date().toISOString().split("T")[0];
          localStorage.setItem(`wheel_spun_${user.id}_${todayDate}`, "true");
        }
      }
    }
  };

  // Render slices using dynamic inline gradient
  const getConicGradient = () => {
    if (sectorsList.length === 0) return "rgba(255, 255, 255, 0.1)";
    const gradientSlices = sectorsList.map((s, idx) => {
      const startAngle = idx * 45;
      const endAngle = (idx + 1) * 45;
      
      let color = s.color;
      if (winningSectorIndex !== null && idx !== winningSectorIndex) {
        if (color.startsWith("#")) {
          color = color.slice(0, 7) + "22"; // dim other sectors heavily (~13% opacity)
        } else {
          color = "rgba(255, 255, 255, 0.15)";
        }
      }
      return `${color} ${startAngle}deg ${endAngle}deg`;
    });
    return `conic-gradient(${gradientSlices.join(", ")})`;
  };

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader 
        title="Daily Wheel Spin" 
        subtitle="Spin once a day to win cash prizes" 
        back="/games" 
        right={
          <div className="glass px-3.5 py-1.5 rounded-full flex items-center gap-2 border border-white/10 shadow-inner select-none">
            <div className="flex items-center gap-1">
              <span className="text-[8px] font-black uppercase text-emerald-400">Win</span>
              <span className="text-xs font-black text-white">₹{(user?.winnings_balance || 0).toLocaleString("en-IN", { minimumFractionDigits: 0 })}</span>
            </div>
            <span className="text-white/10 text-xs">|</span>
            <div className="flex items-center gap-1">
              <span className="text-[8px] font-black uppercase text-amber-500">Bonus</span>
              <span className="text-xs font-black text-white/70">₹{(user?.balance || 0).toLocaleString("en-IN", { minimumFractionDigits: 0 })}</span>
            </div>
          </div>
        }
      />
      <main className="space-y-6 px-4 pb-8 flex-1 flex flex-col justify-between overflow-y-auto max-h-[85vh]">
        
        {/* Top Trophy Banner */}
        <div className="glass rounded-3xl p-4 flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-gold text-neutral-900 animate-pulse-glow">
            <Trophy size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white">Daily Draw Active</p>
            <p className="text-[10px] text-muted-foreground">Admin-configured probability index rewards cash & promo bonuses</p>
          </div>
        </div>

        {/* Wheel Container */}
        <div className="flex flex-col items-center justify-center py-6">
          <div className="relative" style={{ width: "290px", height: "290px" }}>
            
            {/* Pointer Pin at top */}
            <div className="absolute top-[-14px] left-1/2 -translate-x-1/2 z-30" style={{
              width: 0,
              height: 0,
              borderLeft: "12px solid transparent",
              borderRight: "12px solid transparent",
              borderTop: "24px solid var(--neon-pink)",
              filter: "drop-shadow(0px 2px 5px rgba(0,0,0,0.5))"
            }} />

            {/* Glowing outer bezel */}
            <div className="absolute inset-0 rounded-full border-4 border-white/10 glow-primary bg-black/40" />

            {/* Spinning Wheel Slices */}
            <div 
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                background: getConicGradient(),
                transform: `rotate(${rotation}deg)`,
                transition: "none",
                position: "absolute",
                top: 0,
                left: 0,
              }}
            >
              {/* Render dynamic text labels inside wheel segments */}
              {sectorsList.map((s, idx) => {
                const angle = idx * 45 + 22.5; // Centered in the slice
                const shouldFlip = angle > 90 && angle < 270;
                return (
                  <div 
                    key={s.sector_index}
                    className="absolute text-center text-[10px] font-black text-white"
                    style={{
                      top: "50%",
                      left: "50%",
                      width: "120px",
                      height: "30px",
                      transformOrigin: "center center",
                      transform: `translate(-50%, -50%) rotate(${angle - 90}deg) translate(0, -90px) rotate(${shouldFlip ? 180 : 0}deg)`,
                      opacity: winningSectorIndex !== null && idx !== winningSectorIndex ? 0.25 : 1,
                      filter: winningSectorIndex !== null && idx !== winningSectorIndex ? "blur(1px)" : "none",
                      transition: "all 0.5s ease",
                    }}
                  >
                    <span className="bg-black/45 px-2 py-0.5 rounded-full backdrop-blur-[1px] shadow-md select-none border border-white/10">
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Center Core Spin Button */}
            <button
              onClick={handleSpin}
              disabled={spinning || dailyCompleted || loadingConfig}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full w-20 h-20 bg-neutral-900 border-4 border-white/25 text-white font-extrabold text-sm shadow-2xl flex flex-col items-center justify-center hover:scale-105 active:scale-95 transition disabled:opacity-40 disabled:scale-100 cursor-pointer"
              style={{
                boxShadow: "0 0 20px rgba(0, 0, 0, 0.8), inset 0 0 10px rgba(255,255,255,0.15)",
              }}
            >
              {spinning ? (
                <RotateCw size={18} className="animate-spin text-[color:var(--neon)]" />
              ) : (
                <>
                  <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Spin</span>
                  <span className="text-xs uppercase text-gradient">DRAW</span>
                </>
              )}
            </button>
          </div>

          {/* Outcome notification text */}
          {prizeName && (
            <div className="mt-8 text-center animate-fade-in">
              <span className="text-xs text-muted-foreground">YOU WON</span>
              <p className="text-2xl font-black text-[color:var(--gold)] mt-1 flex items-center justify-center gap-1.5">
                <Sparkles size={20} className="text-yellow-400" /> {prizeName}
              </p>
            </div>
          )}
        </div>

        {/* Colors and Prizes Legend */}
        {sectorsList.length > 0 && (
          <div className="glass rounded-3xl p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Color Guide</p>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
              {sectorsList.map((s) => (
                <div key={s.sector_index} className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-full border border-white/10" style={{ backgroundColor: s.color }} />
                  <span className="text-white">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button Details */}
        <div className="space-y-4">
          {dailyCompleted ? (
            <div className="glass rounded-2xl p-4 space-y-3.5 border-yellow-500/20 bg-yellow-500/5">
              <div className="flex items-start gap-3">
                <ShieldAlert className="text-yellow-400 shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="text-xs font-bold text-yellow-400">Daily Spin Complete</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">You have already completed today's draw. Come back tomorrow for another chance to spin!</p>
                </div>
              </div>
              
              {timeLeft && (
                <div className="flex items-center justify-between border-t border-white/5 pt-3 select-none">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Next Spin Unlock</span>
                  <span className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 drop-shadow-md tracking-wider font-mono">
                    {timeLeft}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={handleSpin}
              disabled={spinning || loadingConfig}
              className="gradient-primary w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-50"
            >
              {spinning ? "Wheel Spinning..." : "Spin the Wheel"}
            </button>
          )}

          <div className="glass rounded-2xl p-4 text-[10px] text-muted-foreground space-y-1 text-center">
            <p>• Draw limits are refreshed every midnight (IST)</p>
            <p>• Winnings are credited immediately to your dynamic balance</p>
          </div>
        </div>
      </main>
      {showConfetti && (
        <canvas id="confetti-canvas" className="fixed inset-0 pointer-events-none z-50 w-full h-full" />
      )}
    </div>
  );
}
