import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { Users, Info, Flame, RefreshCw, Zap } from "lucide-react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/games/chicken")({
  head: () => ({ meta: [{ title: "Chicken Road — NeonPlay" }] }),
  component: Chicken,
});

const risks = ["Easy", "Medium", "Hard", "Hardcore"] as const;

// Web Audio API Synthesizer sounds
const playSound = (type: "step" | "cashout" | "gameover" | "start") => {
  if (typeof window === "undefined") return;
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (type === "step") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(580, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === "start") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(293.66, ctx.currentTime); // D4
      osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.18); // D5
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } else if (type === "cashout") {
      const notes = [440, 554.37, 659.25, 880]; // A4 -> C#5 -> E5 -> A5
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
        gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.08);
        osc.stop(ctx.currentTime + i * 0.08 + 0.12);
      });
    } else if (type === "gameover") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.45);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    }
  } catch (e) {
    console.error("Audio Context playback failed", e);
  }
};

function ChickenAvatar({ state }: { state: "idle" | "walk" | "dead" }) {
  if (state === "dead") {
    return (
      <svg className="w-12 h-12 filter drop-shadow-md select-none" viewBox="0 0 64 64">
        <circle cx="32" cy="36" r="18" fill="#cbd5e1" />
        <path d="M24 18 Q28 10 32 18 Q36 10 40 18" fill="#ef4444" />
        {/* Dead eyes X */}
        <path d="M22 28 L28 34 M28 28 L22 34" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M36 28 L42 34 M42 28 L36 34" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="32" cy="41" rx="4" ry="6" fill="#f97316" />
      </svg>
    );
  }
  return (
    <svg className={`w-12 h-12 filter drop-shadow-md select-none ${state === "walk" ? "animate-bounce" : "animate-float"}`} viewBox="0 0 64 64">
      <path d="M24 16 C 24 10, 28 8, 28 14 C 28 8, 32 6, 32 14 C 32 8, 36 10, 36 16" fill="#ef4444" />
      <ellipse cx="32" cy="36" rx="19" ry="17" fill="#ffffff" stroke="#f1f5f9" strokeWidth="1" />
      <ellipse cx="20" cy="38" rx="8" ry="6" fill="#f8fafc" />
      {/* Eyes */}
      <circle cx="36" cy="26" r="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      <circle cx="36" cy="26" r="2.5" fill="#0f172a" />
      <circle cx="48" cy="26" r="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      <circle cx="48" cy="26" r="2.5" fill="#0f172a" />
      <path d="M42 30 L52 34 L42 38 Z" fill="#f97316" />
      <path d="M26 53 L26 58 M26 58 L22 58 M38 53 L38 58 M38 58 L34 58" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function Chicken() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [risk, setRisk] = useState<(typeof risks)[number]>("Medium");
  const [amt, setAmt] = useState(10);
  const [betActive, setBetActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gameState, setGameState] = useState<"idle" | "playing" | "exploded">("idle");
  const [explodedAt, setExplodedAt] = useState<number | null>(null);
  const roadContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (roadContainerRef.current && step > 0) {
      const container = roadContainerRef.current;
      const chickenLeft = 112 + (step - 1) * 96;
      const scrollPosition = chickenLeft - container.clientWidth / 2 + 24; // center chicken
      container.scrollTo({
        left: Math.max(0, scrollPosition),
        behavior: "smooth"
      });
    } else if (roadContainerRef.current && step === 0) {
      roadContainerRef.current.scrollTo({
        left: 0,
        behavior: "smooth"
      });
    }
  }, [step]);

  // Multiplier mapping per step and difficulty
  const getMultipliers = () => {
    switch (risk) {
      case "Easy": return [1.03, 1.07, 1.12, 1.17, 1.23, 1.29, 1.36, 1.44];
      case "Medium": return [1.15, 1.32, 1.52, 1.75, 2.01, 2.31, 2.66, 3.06];
      case "Hard": return [1.45, 2.10, 3.05, 4.42, 6.41, 9.30, 13.48, 19.55];
      case "Hardcore": return [1.90, 3.61, 6.86, 13.03, 24.76, 47.05, 89.39, 169.83];
    }
  };

  const stepsList = getMultipliers();
  const currentMult = step > 0 ? stepsList[step - 1] : 1.00;

  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser(),
  });

  // Fetch transactions list for personal history
  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => api.wallet.getTransactions(),
    refetchInterval: 5000,
  });

  const handleStepForward = async () => {
    if (!betActive) {
      if (amt < 10) {
        toast.error("Minimum bet amount is ₹10.");
        return;
      }
      const totalAvailable = (user?.balance || 0) + (user?.winnings_balance || 0);
      if (user && totalAvailable < amt) {
        toast.error("Insufficient balance to place bet.");
        return;
      }
      setLoading(true);
      try {
        await api.games.chickenBet(amt);
        setBetActive(true);
        setStep(1);
        setGameState("playing");
        setExplodedAt(null);
        playSound("start");
        toast.success("Game started! Hop forward or cash out.");
        queryClient.invalidateQueries({ queryKey: ["auth_user"] });
        queryClient.invalidateQueries({ queryKey: ["transactions"] });
      } catch (err: any) {
        toast.error(err.message || "Failed to start game. Check balance.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Step Limit Check (Max 8 steps)
    if (step >= 8) {
      toast.info("You've reached the end of the road! Cash out your winnings.");
      return;
    }

    // Explode Probability: Easy (10%), Medium (20%), Hard (35%), Hardcore (50%)
    const bombProb = risk === "Easy" ? 0.10 : risk === "Medium" ? 0.20 : risk === "Hard" ? 0.35 : 0.50;
    
    if (Math.random() < bombProb) {
      // Boom!
      playSound("gameover");
      setGameState("exploded");
      setExplodedAt(step + 1); // explode at upcoming step
      toast.error("BOOM! You hit a sewer leak! Better luck next time.");
      
      setTimeout(() => {
        setStep(0);
        setBetActive(false);
        setGameState("idle");
        setExplodedAt(null);
      }, 2500);

      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      return;
    }

    playSound("step");
    setStep((s) => s + 1);
  };

  const handleCashout = async () => {
    if (!betActive) {
      toast.error("No active bet to cash out.");
      return;
    }

    setLoading(true);
    const winAmt = Math.round(amt * currentMult);
    try {
      await api.games.chickenCashout({
        amount: amt,
        win_amount: winAmt,
        steps: step
      });
      playSound("cashout");
      toast.success(`Congratulations! Cashed out ₹${winAmt}!`);
      setStep(0);
      setBetActive(false);
      setGameState("idle");
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (err: any) {
      toast.error(err.message || "Cashout failed.");
    } finally {
      setLoading(false);
    }
  };

  // Helper to parse Chicken bets history
  const buildChickenHistory = (txs: any[]) => {
    const list = [];
    const chkTxs = txs.filter((t) => t.method === "Chicken");
    for (let i = 0; i < chkTxs.length; i++) {
      const tx = chkTxs[i];
      if (tx.type === "bet") {
        const winTx = chkTxs[i - 1];
        if (winTx && winTx.type === "win") {
          list.push({
            id: tx.id,
            type: "win",
            amount: tx.amount,
            payout: winTx.amount,
            steps: winTx.details?.steps_completed || 0,
            created_at: tx.created_at,
          });
        } else {
          list.push({
            id: tx.id,
            type: "loss",
            amount: tx.amount,
            payout: 0,
            steps: 0,
            created_at: tx.created_at,
          });
        }
      }
    }
    return list;
  };

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader 
        title="Chicken Road" 
        subtitle="Online: 2,127 players" 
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
      <main className="px-4 pb-8 overflow-y-auto max-h-[85vh]">
        
        {/* Unified Game Card */}
        <div className="glass rounded-3xl p-3.5 space-y-4 shadow-2xl border border-white/10 bg-neutral-950/40 backdrop-blur-md">
          {/* Multiplier / Winnings Header */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Multiplier</p>
              <p className="text-3xl font-black text-gradient-primary">{currentMult.toFixed(2)}x</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Winnings</p>
              <p className="text-xl font-extrabold text-emerald-400">₹{Math.round(amt * currentMult)}</p>
            </div>
          </div>

          {/* Horizontal scrollable road street */}
          <div ref={roadContainerRef} className="relative overflow-x-auto no-scrollbar py-6 rounded-2xl bg-neutral-900 border border-white/5 min-h-[160px]">
            {/* White Dashed center line of the road */}
            <div className="absolute inset-y-0 left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.08)_0_12px,transparent_12px_24px)]" />

            <div className="relative flex items-center min-w-[760px] gap-8 px-6">
              
              {/* Left Doorway Arch */}
              <div className="relative w-12 h-20 bg-neutral-800 rounded-t-full border-t border-l border-r border-white/10 flex items-center justify-center shrink-0">
                <span className="text-[9px] font-bold text-muted-foreground uppercase rotate-90">Start</span>
              </div>

              {/* Steps/Stepping Stones */}
              {stepsList.map((m, i) => {
                const stepNum = i + 1;
                const isPast = stepNum < step;
                const isCurrent = stepNum === step;
                const isNext = stepNum === step + 1 && betActive && gameState === "playing";
                const isExplosionSite = stepNum === explodedAt && gameState === "exploded";

                return (
                  <div key={i} className="flex flex-col items-center gap-5 relative w-16 shrink-0 z-10">
                    
                    {/* Multiplier plate indicator */}
                    <div 
                      className={`h-11 w-11 rounded-full flex items-center justify-center text-xs font-black border transition select-none shadow-md ${
                        isPast
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                          : isCurrent
                          ? "bg-emerald-500 border-emerald-400 text-white animate-pulse-glow"
                          : isNext
                          ? "bg-primary/10 border-primary/40 text-primary animate-pulse cursor-pointer"
                          : "bg-neutral-800/80 border-white/5 text-muted-foreground"
                      }`}
                    >
                      {m.toFixed(2)}x
                    </div>

                    {/* Sewer drain cover */}
                    <div className="relative h-10 w-10 bg-neutral-800 rounded-full border border-white/10 flex items-center justify-center">
                      <div className="h-7 w-7 bg-black rounded-full border border-neutral-700/80 repeating-radial-stripes flex items-center justify-center">
                        {isExplosionSite && (
                          <div className="absolute inset-0 bg-red-500/20 rounded-full flex items-center justify-center animate-ping">
                            <Flame size={18} className="text-red-500 animate-bounce" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Dynamic Chicken Sprite position mapping on road */}
              <div 
                className="absolute bottom-6 transition-all duration-300"
                style={{
                  left: step === 0 ? "24px" : `${112 + (step - 1) * 96}px`
                }}
              >
                <ChickenAvatar state={gameState === "exploded" ? "dead" : betActive && step > 0 ? "walk" : "idle"} />
              </div>

            </div>
          </div>

          {/* Difficulty Selectors (Tabs) */}
          <div className="pt-3.5 border-t border-white/5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Difficulty</p>
            <div className="grid grid-cols-4 gap-2">
              {risks.map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={betActive}
                  onClick={() => setRisk(r)}
                  className={`rounded-2xl py-2.5 text-[11px] font-bold transition-all ${risk === r ? "gradient-neon text-white font-black" : "bg-white/5 hover:bg-white/10"} disabled:opacity-50`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Stake Amount choices */}
          <div className="pt-3.5 border-t border-white/5">
            <div className="flex justify-between items-center mb-2">
              <p className="text-[10px] uppercase font-bold text-muted-foreground">Stake Amount</p>
              <span className="text-[10px] font-bold text-[color:var(--primary)]">INR</span>
            </div>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {[10, 20, 50, 100].map((v) => (
                <button 
                  key={v} 
                  type="button"
                  disabled={betActive}
                  onClick={() => setAmt(v)} 
                  className={`rounded-xl py-2.5 text-[11px] font-bold transition-all ${amt === v ? "gradient-primary text-primary-foreground font-black" : "bg-white/5 hover:bg-white/10"} disabled:opacity-50`}
                >
                  ₹{v}
                </button>
              ))}
            </div>
            <div className="bg-black/40 rounded-xl py-2 px-3 border border-white/5 flex items-center justify-between">
              <span className="text-xs text-muted-foreground font-semibold">Custom</span>
              <input 
                type="number" 
                value={amt} 
                disabled={betActive}
                onChange={(e) => setAmt(Number(e.target.value))}
                className="text-right text-sm font-bold bg-transparent outline-none w-28 text-white focus:ring-0 focus:border-none border-none p-0" 
              />
            </div>
          </div>

          {/* Action Controls */}
          <div className="pt-3.5 border-t border-white/5 grid grid-cols-2 gap-3">
            <button
              onClick={handleStepForward}
              disabled={loading || gameState === "exploded"}
              className="gradient-primary rounded-2xl py-3.5 text-sm font-bold text-primary-foreground glow-primary flex items-center justify-center gap-1.5 disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all"
            >
              {betActive ? (
                <>Step Forward</>
              ) : (
                <>Play Game</>
              )}
            </button>
            <button
              onClick={handleCashout}
              disabled={!betActive || loading || gameState === "exploded"}
              className="gradient-gold rounded-2xl py-3.5 text-sm font-bold text-neutral-900 flex items-center justify-center gap-1.5 disabled:opacity-30 hover:brightness-110 active:scale-95 transition-all"
            >
              <Zap size={15} /> Cash Out ₹{Math.round(amt * currentMult)}
            </button>
          </div>
        </div>

        {/* Live personal history list */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">My Chicken Bets</h2>
            <span className="text-[10px] text-muted-foreground">Recent Steps</span>
          </div>
          
          <div className="glass rounded-3xl p-4 max-h-60 overflow-y-auto space-y-3">
            {transactions && buildChickenHistory(transactions).length > 0 ? (
              buildChickenHistory(transactions).map((item) => (
                <div key={item.id} className="flex items-center justify-between border-b border-white/5 pb-2.5 last:border-b-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className={`grid h-8 w-8 place-items-center rounded-xl ${
                      item.type === "win" ? "bg-emerald-500/10 border border-emerald-500/30" : "bg-rose-500/10 border border-rose-500/30"
                    }`}>
                      <RefreshCw size={14} className={item.type === "win" ? "text-emerald-400" : "text-rose-400"} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">₹{item.amount}</p>
                      <p className="text-[9px] text-muted-foreground">{new Date(item.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {item.type === "win" ? (
                      <>
                        <p className="text-xs font-black text-emerald-400">+₹{item.payout}</p>
                        <p className="text-[9px] font-bold text-emerald-500">{item.steps} Steps Completed</p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-rose-400">₹0</p>
                        <p className="text-[9px] text-rose-500/80">Exploded</p>
                      </>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-center text-muted-foreground py-4">No recent bets placed on Chicken Road yet.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
