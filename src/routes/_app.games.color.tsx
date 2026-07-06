import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { Trophy, X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/games/color")({
  head: () => ({ meta: [{ title: "Color Prediction — NeonPlay" }] }),
  component: Color,
});

const colors = [
  { key: "green", odds: "2x" },
  { key: "violet", odds: "4.5x" },
  { key: "red", odds: "2x" },
];

const colorButtonStyles = {
  green: {
    background: "linear-gradient(to bottom, #10b981 0%, #047857 100%)",
    border: "2px solid #a7f3d0",
    boxShadow: "0 6px 0 #064e3b, 0 10px 20px rgba(0, 0, 0, 0.4)",
    textShadow: "0 1px 2px rgba(0, 0, 0, 0.6)",
    text: "GREEN",
  },
  violet: {
    background: "linear-gradient(to bottom, #a855f7 0%, #6b21a8 100%)",
    border: "2px solid #e9d5ff",
    boxShadow: "0 6px 0 #4c1d95, 0 10px 20px rgba(0, 0, 0, 0.4)",
    textShadow: "0 1px 2px rgba(0, 0, 0, 0.6)",
    text: "VIOLET",
  },
  red: {
    background: "linear-gradient(to bottom, #ef4444 0%, #b91c1c 100%)",
    border: "2px solid #fca5a5",
    boxShadow: "0 6px 0 #7f1d1d, 0 10px 20px rgba(0, 0, 0, 0.4)",
    textShadow: "0 1px 2px rgba(0, 0, 0, 0.6)",
    text: "RED",
  }
};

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

function Color() {
  const queryClient = useQueryClient();
  const [t, setT] = useState(30);
  const [pick, setPick] = useState<string | null>(null);
  const [amt, setAmt] = useState(10);
  const [multiplier, setMultiplier] = useState(1);
  const [betDrawerOpen, setBetDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Result popup states
  const [lastPlacedBet, setLastPlacedBet] = useState<{ round: string; amount: number; color: string } | null>(null);
  const [roundResultModal, setRoundResultModal] = useState<{
    show: boolean;
    betColor: string;
    winningColor: string;
    status: "win" | "loss";
    payout: number;
    amount: number;
    roundNumber: string;
  } | null>(null);
  const prevRoundRef = useRef<string | null>(null);

  // Fetch status, round number, and history list from API
  const { data: status, refetch } = useQuery({
    queryKey: ["color_status"],
    queryFn: () => api.games.colorStatus(),
    refetchInterval: 10000
  });

  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser(),
  });

  // Fetch user transactions list for live betting history
  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => api.wallet.getTransactions(),
    refetchInterval: 5000
  });

  useEffect(() => {
    if (status) {
      setT(status.time_left);
    }
  }, [status]);

  useEffect(() => {
    const id = setInterval(() => {
      setT((v) => {
        if (v <= 1) {
          refetch();
          queryClient.invalidateQueries({ queryKey: ["auth_user"] });
          queryClient.invalidateQueries({ queryKey: ["transactions"] });
          return 30;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [refetch, queryClient]);

  // Play beep sound in the final 4 seconds
  useEffect(() => {
    if (t <= 4 && t > 0) {
      playBeep(t === 1 ? 1000 : 700, 0.12);
    }
  }, [t]);

  // Round change effect: checks if user betted on the completed round and settled win/loss
  useEffect(() => {
    if (status?.round_number) {
      if (prevRoundRef.current && prevRoundRef.current !== status.round_number) {
        const finishedRound = prevRoundRef.current;
        if (lastPlacedBet && lastPlacedBet.round === finishedRound) {
          // Delay by 1.5s to let transaction sync
          setTimeout(async () => {
            try {
              const txs = await api.wallet.getTransactions();
              const colorTxs = txs.filter((t) => t.method === "Color");
              
              const matchingWin = colorTxs.find(
                (tx) => tx.type === "win" && tx.details?.round_number === finishedRound && tx.details?.bet_color === lastPlacedBet.color
              );
              
              const isWin = !!matchingWin;
              const payout = matchingWin ? Number(matchingWin.amount) : 0;
              const fallbackWinningColor = status?.history && status.history.length > 0 
                ? status.history[status.history.length - 1] 
                : (isWin ? lastPlacedBet.color : (lastPlacedBet.color === "green" ? "red" : "green"));

              setRoundResultModal({
                show: true,
                betColor: lastPlacedBet.color,
                winningColor: matchingWin?.details?.winning_color || fallbackWinningColor,
                status: isWin ? "win" : "loss",
                payout,
                amount: lastPlacedBet.amount,
                roundNumber: finishedRound
              });
            } catch (err) {
              console.error("Error fetching round result:", err);
            }
          }, 1500);
        }
      }
      prevRoundRef.current = status.round_number;
    }
  }, [status?.round_number, lastPlacedBet]);

  const handleConfirmBet = async () => {
    if (!pick || !status?.round_number) {
      toast.error("Please pick a color first.");
      return;
    }

    const totalBetAmount = amt * multiplier;

    const totalAvailable = (user?.balance || 0) + (user?.winnings_balance || 0);
    if (user && totalAvailable < totalBetAmount) {
      toast.error("Insufficient balance to place bet.");
      return;
    }

    setSubmitting(true);
    try {
      await api.games.colorBet({
        amount: totalBetAmount,
        color: pick,
        round_number: status.round_number
      });
      toast.success(`Bet placed on ${pick.toUpperCase()} for round #${status.round_number}!`);
      
      setLastPlacedBet({
        round: status.round_number,
        amount: totalBetAmount,
        color: pick
      });

      setBetDrawerOpen(false);
      setPick(null);
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to place bet.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRandomBet = () => {
    const allOptions = ["green", "red", "violet"];
    const randomPick = allOptions[Math.floor(Math.random() * allOptions.length)];
    setPick(randomPick);
    setAmt(10);
    setMultiplier(1);
    setBetDrawerOpen(true);
  };

  // Helper to build Color bet history from transactions
  const buildColorHistory = (txs: any[]) => {
    const list = [];
    const colorTx = txs.filter((t) => t.method === "Color");
    
    const bets = colorTx.filter((t) => t.type === "bet");
    const wins = colorTx.filter((t) => t.type === "win");

    for (const bet of bets) {
      const roundNum = bet.details?.round_number;
      const betColor = bet.details?.bet_color;
      
      if (bet.status === "pending") {
        list.push({
          id: bet.id,
          round_number: roundNum,
          bet_color: betColor,
          winning_color: null,
          type: "pending",
          amount: bet.amount,
          payout: 0,
          created_at: bet.created_at,
        });
      } else if (bet.status === "failed") {
        list.push({
          id: bet.id,
          round_number: roundNum,
          bet_color: betColor,
          winning_color: bet.details?.winning_color,
          type: "loss",
          amount: bet.amount,
          payout: 0,
          created_at: bet.created_at,
        });
      } else if (bet.status === "success") {
        const win = wins.find((w) => w.details?.round_number === roundNum);
        list.push({
          id: bet.id,
          round_number: roundNum,
          bet_color: betColor,
          winning_color: win?.details?.winning_color || betColor,
          type: "win",
          amount: bet.amount,
          payout: win ? win.amount : (bet.amount * (betColor === "violet" ? 4.5 : 1.98)),
          created_at: bet.created_at,
        });
      }
    }
    return list;
  };

  const roundNum = status?.round_number ?? "Loading...";
  const history = status?.history ?? ["red", "green", "violet", "green", "red", "green", "red", "green"];
  const pct = (t / 30) * 100;

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader 
        title="Color Prediction" 
        subtitle={`Round #${roundNum}`} 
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
      <main className="space-y-5 px-4 overflow-y-auto max-h-[85vh] pb-8">
        {/* Timer */}
        <div className="glass relative flex items-center justify-between overflow-hidden rounded-3xl p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Next round in</p>
            <p className="mt-1 text-4xl font-black text-gradient-neon">00:{t.toString().padStart(2, "0")}</p>
          </div>
          <div className="relative grid h-20 w-20 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
              <circle cx="18" cy="18" r="15" fill="none" stroke="url(#grad)" strokeWidth="3" strokeLinecap="round"
                strokeDasharray={`${(pct * 94.2) / 100} 100`} />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4ade80" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </svg>
            <span className="text-lg font-black">{t}</span>
          </div>
        </div>

        {/* Glossy Pick Buttons */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          {colors.map((c) => {
            const style = colorButtonStyles[c.key as keyof typeof colorButtonStyles];
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setPick(c.key);
                  setAmt(10);
                  setMultiplier(1);
                  setBetDrawerOpen(true);
                }}
                style={{
                  background: style.background,
                  border: style.border,
                  boxShadow: style.boxShadow,
                  textShadow: style.textShadow,
                }}
                className="relative active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.6)] overflow-hidden rounded-2xl py-4 px-2 text-white transition-all select-none cursor-pointer"
              >
                <div style={{
                  position: "absolute",
                  top: "2px",
                  left: "4px",
                  right: "4px",
                  height: "35%",
                  background: "linear-gradient(to bottom, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 100%)",
                  borderRadius: "10px 10px 4px 4px",
                  pointerEvents: "none"
                }} />
                <p className="relative text-sm font-black tracking-wider uppercase">{style.text}</p>
                <p className="relative mt-1 text-[10px] font-bold opacity-80">{c.odds}</p>
              </button>
            );
          })}
        </div>

        {/* Result history */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Recent Results</h2>
            <span 
              onClick={handleRandomBet}
              className="flex items-center gap-1 text-[11px] font-black text-amber-400 border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 rounded-full hover:bg-amber-500/20 active:scale-95 transition-all cursor-pointer select-none"
            >
              🎲 Random Bet
            </span>
          </div>
          <div className="glass rounded-2xl p-3">
            <div className="flex gap-2">
              {history.map((h, i) => (
                <span
                  key={i}
                  style={{
                    background: colorButtonStyles[h as keyof typeof colorButtonStyles]?.background || "#333",
                    border: colorButtonStyles[h as keyof typeof colorButtonStyles]?.border || "1px solid #444",
                    boxShadow: "inset 0 1px 1px rgba(255,255,255,0.3)"
                  }}
                  className="grid h-8 w-8 place-items-center rounded-full text-[11px] font-black text-white capitalize"
                >
                  {h ? h[0].toUpperCase() : "?"}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Live Personal Bet History list */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">My Color Bets</h2>
            <span className="text-[10px] text-muted-foreground">Recent Rounds</span>
          </div>
          
          <div className="glass rounded-3xl p-4 max-h-60 overflow-y-auto space-y-3">
            {transactions && buildColorHistory(transactions).length > 0 ? (
              buildColorHistory(transactions).map((item) => (
                <div key={item.id} className="flex items-center justify-between border-b border-white/5 pb-3.5 last:border-b-0 last:pb-0">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">Round #{item.round_number}</span>
                      <span className="text-[9px] text-muted-foreground">{new Date(item.created_at).toLocaleTimeString()}</span>
                    </div>
                    
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-muted-foreground font-semibold">Bet:</span>
                        <span 
                          style={{
                            background: colorButtonStyles[item.bet_color as keyof typeof colorButtonStyles]?.background || "#333",
                            borderRadius: "6px",
                            padding: "2px 6px",
                            fontSize: "9px",
                            fontWeight: "bold",
                            color: "#fff",
                            textTransform: "uppercase"
                          }}
                        >
                          {item.bet_color}
                        </span>
                      </div>
                      
                      {item.type !== "pending" && (
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-muted-foreground font-semibold">Result:</span>
                          <span 
                            style={{
                              background: colorButtonStyles[(item.winning_color || item.bet_color) as keyof typeof colorButtonStyles]?.background || "#333",
                              borderRadius: "6px",
                              padding: "2px 6px",
                              fontSize: "9px",
                              fontWeight: "bold",
                              color: "#fff",
                              textTransform: "uppercase"
                            }}
                          >
                            {item.winning_color || (item.type === "win" ? item.bet_color : "unknown")}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {item.type === "win" ? (
                      <>
                        <p className="text-xs font-black text-emerald-400">+₹{Number(item.payout).toFixed(2)}</p>
                        <p className="text-[9px] font-bold text-emerald-500">Won</p>
                      </>
                    ) : item.type === "loss" ? (
                      <>
                        <p className="text-xs font-black text-rose-400">-₹{Number(item.amount).toFixed(2)}</p>
                        <p className="text-[9px] font-bold text-rose-500">Lost</p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-yellow-400">₹{Number(item.amount).toFixed(2)}</p>
                        <p className="text-[9px] text-yellow-500/80">Pending</p>
                      </>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-center text-muted-foreground py-4">No recent bets placed on Color Prediction yet.</p>
            )}
          </div>
        </div>
      </main>

      {/* Last 4 seconds big countdown highlight overlay */}
      {t <= 4 && t > 0 && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-[2px] pointer-events-none animate-fade-in">
          <div className="relative flex items-center justify-center h-48 w-48 rounded-full border-4 border-white/20 shadow-2xl animate-pulse">
            <div className="absolute inset-2 rounded-full border-2 border-white/30" />
            <div className="absolute inset-4 rounded-full border border-white/40" />
            <span className="text-7xl font-black text-white tracking-widest">{t}</span>
          </div>
        </div>
      )}

      {/* Centered Betting Modal Popup */}
      {betDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="absolute inset-0" onClick={() => setBetDrawerOpen(false)} />
          <div className="relative w-full max-w-md rounded-[32px] bg-[#0d0e1c] border border-white/10 p-6 pb-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <span className="text-sm font-black text-white">Bets</span>
              <button 
                onClick={() => setBetDrawerOpen(false)} 
                className="p-1 rounded-full bg-white/5 text-muted-foreground hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 flex justify-center">
              {pick && (
                <div 
                  style={{
                    background: colorButtonStyles[pick as keyof typeof colorButtonStyles]?.background || "#333",
                    border: colorButtonStyles[pick as keyof typeof colorButtonStyles]?.border || "1px solid rgba(255,255,255,0.2)",
                    width: "120px"
                  }}
                  className="relative overflow-hidden rounded-2xl py-2 text-center text-white"
                >
                  <div style={{
                    position: "absolute",
                    top: "2px",
                    left: "4px",
                    right: "4px",
                    height: "35%",
                    background: "linear-gradient(to bottom, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 100%)",
                    borderRadius: "10px 10px 4px 4px",
                    pointerEvents: "none"
                  }} />
                  <span className="text-xs font-black tracking-wider uppercase">{pick}</span>
                </div>
              )}
            </div>

            <div className="mt-6">
              <div className="grid grid-cols-6 gap-2">
                {[5, 10, 50, 100, 500, 1000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmt(v)}
                    className={`rounded-xl py-3 text-xs font-black transition-all ${
                      amt === v 
                        ? (pick === "green" ? "bg-emerald-500 text-white" : pick === "violet" ? "bg-[#a855f7] text-white" : "bg-rose-500 text-white") 
                        : "bg-white/5 text-muted-foreground hover:bg-white/10"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">Multiplier:</span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setMultiplier(m => Math.max(m - 1, 1))}
                    className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center font-bold text-white hover:bg-white/10 active:scale-95 transition cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-sm font-black text-white min-w-8 text-center">{multiplier}</span>
                  <button
                    onClick={() => setMultiplier(m => m + 1)}
                    className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center font-bold text-white hover:bg-white/10 active:scale-95 transition cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[5, 10, 20, 50, 100].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMultiplier(m)}
                    className={`rounded-lg py-1.5 text-[10px] font-bold transition-all ${
                      multiplier === m 
                        ? "bg-[#00f2fe]/10 border border-[#00f2fe]/40 text-[#00f2fe]" 
                        : "bg-white/5 text-muted-foreground hover:bg-white/10"
                    }`}
                  >
                    x{m}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleConfirmBet}
              disabled={submitting}
              className="gradient-primary mt-8 w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground shadow-lg active:scale-[0.98] transition-transform disabled:opacity-40"
            >
              {submitting ? "Confirming..." : `Total Price ₹${amt * multiplier}`}
            </button>
          </div>
        </div>
      )}

      {/* Round Result Modal */}
      {roundResultModal && roundResultModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1.5px] animate-fade-in p-4">
          <div className="relative w-full max-w-sm rounded-[32px] bg-gradient-to-b from-[#1b1c30] to-[#0f101d] border border-white/10 p-6 text-center shadow-2xl">
            <h3 className="text-white font-extrabold text-sm uppercase tracking-wider opacity-90">
              Round Result
            </h3>
            
            <div className="my-6 space-y-4 flex flex-col items-center">
              <div 
                style={{
                  background: colorButtonStyles[roundResultModal.winningColor as keyof typeof colorButtonStyles]?.background || "#333",
                  border: colorButtonStyles[roundResultModal.winningColor as keyof typeof colorButtonStyles]?.border || "1px solid rgba(255,255,255,0.2)",
                  boxShadow: "inset 0 1px 1px rgba(255,255,255,0.4)"
                }}
                className="px-6 py-2 rounded-full text-sm font-black text-white uppercase shadow-md tracking-wider capitalize"
              >
                {roundResultModal.winningColor}
              </div>

              {roundResultModal.status === "win" ? (
                <div className="space-y-1">
                  <p className="text-emerald-400 font-extrabold text-xs uppercase tracking-wide">Congratulations!</p>
                  <h2 className="text-3xl font-black text-emerald-400">
                    +₹{Number(roundResultModal.payout).toFixed(2)}
                  </h2>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-rose-400 font-extrabold text-xs uppercase tracking-wide">Better luck next time!</p>
                  <h2 className="text-3xl font-black text-rose-400">
                    -₹{Number(roundResultModal.amount).toFixed(2)}
                  </h2>
                </div>
              )}
            </div>

            <p className="text-[10px] text-muted-foreground uppercase font-semibold">
              Round ID: <span className="text-white font-bold select-all">{roundResultModal.roundNumber}</span>
            </p>

            <button
              onClick={() => setRoundResultModal(null)}
              className="mt-6 w-full rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 py-3 text-xs font-bold text-white tracking-wider uppercase transition cursor-pointer active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
