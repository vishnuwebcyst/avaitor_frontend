import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Plane, Users, Minus, Plus, Zap } from "lucide-react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/games/aviator")({
  head: () => ({ meta: [{ title: "Aviator — NeonPlay" }] }),
  component: Aviator,
});

// Helper for shared AudioContext to handle browser autoplay policies reliably
let sharedAudioCtx: AudioContext | null = null;
const getAudioContext = () => {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
};

const gameAudio = typeof window !== "undefined" ? new Audio("/game_audio.mp3") : null;
if (gameAudio) {
  gameAudio.loop = true;
  gameAudio.volume = 0.25;
}

const startEngineSound = () => {
  if (gameAudio) {
    gameAudio.currentTime = 0;
    gameAudio.playbackRate = 1.0;
    gameAudio.play().catch((e) => console.log("Audio playback deferred", e));
  }
};

const updateEngineFrequency = (mult: number) => {
  if (gameAudio) {
    gameAudio.playbackRate = Math.min(1.4, 1.0 + (mult - 1) * 0.04);
  }
};

const stopEngineSound = () => {
  if (gameAudio) {
    gameAudio.pause();
    gameAudio.currentTime = 0;
    gameAudio.playbackRate = 1.0;
  }
};

// Helper for synthesizer sounds using Web Audio API
const playSound = (type: "beep" | "cashout" | "crash" | "start") => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    
    if (type === "beep") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(380, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === "start") {
      // Propeller sweep rising takeoff sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === "cashout") {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5 -> E5 -> G5 -> C6
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08);
        gain.gain.setValueAtTime(0.07, ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.08);
        osc.stop(ctx.currentTime + i * 0.08 + 0.15);
      });
    } else if (type === "crash") {
      // Explosion crash sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(30, ctx.currentTime + 0.6);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    }
  } catch (e) {
    console.error("Audio Context playback failed", e);
  }
};

interface LivePlayer {
  username: string;
  betAmount: number;
  cashoutMult: number | null;
  winAmount: number | null;
  hasCashedOut: boolean;
}

const mockUsernames = [
  "i***e", "d***a", "s***r", "r***1", "a***a", "d***3", "m***o", "u***5",
  "s***7", "s***3", "v***2", "n***i", "q***7", "z***t", "g***0", "w***8"
];

function Aviator() {
  const queryClient = useQueryClient();
  const [gameState, setGameState] = useState<"waiting" | "flying" | "crashed">("waiting");
  const [countdown, setCountdown] = useState(5.0);
  const [mult, setMult] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(2.5);
  const [amount, setAmount] = useState(100);
  
  // Bet states
  const [betPlaced, setBetPlaced] = useState(false); // placed for next round
  const [activeBet, setActiveBet] = useState(false); // active in current round
  const [cashed, setCashed] = useState<number | null>(null); // cashed out multiplier
  
  // Action triggers
  const [placingBet, setPlacingBet] = useState(false);
  const [cashingOut, setCashingOut] = useState(false);
  
  // Tabs for history panel
  const [activeTab, setActiveTab] = useState<"all" | "my">("all");
  
  // Simulated other players
  const [livePlayers, setLivePlayers] = useState<LivePlayer[]>([]);

  // Dynamic round history multipliers state
  const [historyList, setHistoryList] = useState<number[]>([1.24, 2.08, 1.02, 5.62, 1.87, 3.14, 1.11, 8.9, 1.45]);

  // Auto Cashout states
  const [autoCashoutEnabled, setAutoCashoutEnabled] = useState(false);
  const [autoCashoutMult, setAutoCashoutMult] = useState(2.00);

  // Pagination for My Bets
  const [myBetsPage, setMyBetsPage] = useState(1);

  const raf = useRef<number | undefined>(undefined);
  const gameStateRef = useRef(gameState);
  const crashPointRef = useRef(crashPoint);
  const multRef = useRef(mult);
  const betPlacedRef = useRef(betPlaced);
  const activeBetRef = useRef(activeBet);
  const autoCashoutEnabledRef = useRef(autoCashoutEnabled);
  const autoCashoutMultRef = useRef(autoCashoutMult);
  const amountRef = useRef(amount);

  // SVG and DOM refs for smooth 60fps direct manipulation
  const pathLineRef = useRef<SVGPathElement>(null);
  const pathFillRef = useRef<SVGPathElement>(null);
  const planeGroupRef = useRef<SVGGElement>(null);
  const multTextRef = useRef<HTMLParagraphElement>(null);

  // Autoplay Web Audio API unlock listener
  useEffect(() => {
    const unlock = () => {
      getAudioContext();
      document.removeEventListener("click", unlock);
      document.removeEventListener("touchstart", unlock);
    };
    document.addEventListener("click", unlock);
    document.addEventListener("touchstart", unlock);
    return () => {
      document.removeEventListener("click", unlock);
      document.removeEventListener("touchstart", unlock);
    };
  }, []);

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

  // Fetch game settings from backend
  const { data: settings } = useQuery({
    queryKey: ["game_settings"],
    queryFn: () => api.getSettings(),
  });

  // Helper to generate realistic crash point based on admin settings
  const generateCrashPoint = () => {
    const minMult = settings?.aviator_min_multiplier ?? 1.00;
    const maxMult = settings?.aviator_max_multiplier ?? 20.00;
    const instantProb = (settings?.aviator_instant_crash_probability ?? 10) / 100;
    const lowProb = (settings?.aviator_low_multiplier_probability ?? 40) / 100;
    const midProb = (settings?.aviator_mid_multiplier_probability ?? 30) / 100;

    const r = Math.random();

    // 1. Instant crash (exactly at minMult, e.g. 1.00)
    if (r < instantProb) {
      return minMult;
    }

    // 2. Low multiplier (1.01 to min(1.50, maxMult))
    if (r < (instantProb + lowProb)) {
      const minVal = Math.min(1.01, maxMult);
      const maxVal = Math.min(1.50, maxMult);
      return minVal + Math.random() * (maxVal - minVal);
    }

    // 3. Mid multiplier (1.50 to min(3.00, maxMult))
    if (r < (instantProb + lowProb + midProb)) {
      const minVal = Math.min(1.50, maxMult);
      const maxVal = Math.min(3.00, maxMult);
      return minVal + Math.random() * (maxVal - minVal);
    }

    // 4. High multiplier (3.00 to min(8.00, maxMult)) - 15% probability
    if (r < (instantProb + lowProb + midProb + 0.15)) {
      const minVal = Math.min(3.00, maxMult);
      const maxVal = Math.min(8.00, maxMult);
      return minVal + Math.random() * (maxVal - minVal);
    }

    // 5. Very high multiplier (8.00 to maxMult)
    const minVal = Math.min(8.00, maxMult);
    return minVal + Math.random() * (Math.max(minVal, maxMult) - minVal);
  };

  // Generate simulated players at the start of waiting state
  const initializeLivePlayers = () => {
    const players: LivePlayer[] = [];
    const count = 8 + Math.floor(Math.random() * 8);
    for (let i = 0; i < count; i++) {
      const username = mockUsernames[Math.floor(Math.random() * mockUsernames.length)];
      const betAmount = [10, 20, 50, 100, 200, 500][Math.floor(Math.random() * 6)];
      players.push({
        username,
        betAmount,
        cashoutMult: null,
        winAmount: null,
        hasCashedOut: false
      });
    }
    setLivePlayers(players);
  };

  useEffect(() => {
    // 1. Read from localStorage
    const savedRoundStart = localStorage.getItem("aviator_round_start");
    const savedCrashPoint = localStorage.getItem("aviator_crash_point");
    const savedBetPlaced = localStorage.getItem("aviator_bet_placed") === "true";
    const savedActiveBet = localStorage.getItem("aviator_active_bet") === "true";
    const savedCashed = localStorage.getItem("aviator_cashed");
    const savedAmount = localStorage.getItem("aviator_amount");
    const savedAutoMult = localStorage.getItem("aviator_auto_cashout_mult");
    const savedAutoEnabled = localStorage.getItem("aviator_auto_cashout_enabled");

    let roundStart = savedRoundStart ? parseInt(savedRoundStart, 10) : Date.now();
    let currentCrashPointVal = savedCrashPoint ? parseFloat(savedCrashPoint) : generateCrashPoint();

    // Check if the saved round has already crashed and completed
    const crashFlightTime = Math.log((currentCrashPointVal + 1) / 2) / 0.07;
    const totalRoundDuration = 5 + crashFlightTime + 3; // 5s waiting + flightTime + 3s crashed
    const elapsedOnLoad = (Date.now() - roundStart) / 1000;

    if (elapsedOnLoad >= totalRoundDuration) {
      // The saved round has already finished. Start a new round!
      roundStart = Date.now();
      currentCrashPointVal = generateCrashPoint();
      localStorage.setItem("aviator_round_start", roundStart.toString());
      localStorage.setItem("aviator_crash_point", currentCrashPointVal.toString());
      
      // Since round finished while offline, reset active/cashed states
      localStorage.removeItem("aviator_active_bet");
      localStorage.removeItem("aviator_cashed");
      localStorage.removeItem("aviator_bet_placed");
      localStorage.removeItem("aviator_auto_cashout_mult");
      localStorage.removeItem("aviator_auto_cashout_enabled");
      
      setActiveBet(false);
      activeBetRef.current = false;
      setCashed(null);
    } else {
      // Restore states
      if (savedBetPlaced) {
        setBetPlaced(true);
        betPlacedRef.current = true;
      }
      if (savedActiveBet) {
        setActiveBet(true);
        activeBetRef.current = true;
      }
      if (savedCashed !== null && savedCashed !== undefined && savedCashed !== "null") {
        setCashed(parseFloat(savedCashed));
      }
      if (savedAmount) {
        setAmount(parseInt(savedAmount, 10));
      }
      if (savedAutoMult) {
        setAutoCashoutMult(parseFloat(savedAutoMult));
      }
      if (savedAutoEnabled !== null) {
        setAutoCashoutEnabled(savedAutoEnabled === "true");
      }
    }

    const tick = () => {
      const now = Date.now();
      const elapsed = (now - roundStart) / 1000; // in seconds

      const crashFlightTime = Math.log((currentCrashPointVal + 1) / 2) / 0.07;
      const totalRoundDuration = 5 + crashFlightTime + 3;

      if (elapsed >= totalRoundDuration) {
        // Round is over! Start a new round.
        roundStart = Date.now();
        currentCrashPointVal = generateCrashPoint();
        localStorage.setItem("aviator_round_start", roundStart.toString());
        localStorage.setItem("aviator_crash_point", currentCrashPointVal.toString());

        // Transition states
        setGameState("waiting");
        gameStateRef.current = "waiting";
        setCountdown(5.0);
        initializeLivePlayers();

        setCashed(null);
        localStorage.removeItem("aviator_cashed");
        
        // Hide plane & reset path in DOM
        if (planeGroupRef.current) {
          planeGroupRef.current.style.display = "none";
        }
        pathLineRef.current?.setAttribute("d", "M 5,95");
        pathFillRef.current?.setAttribute("d", "M 5,95 Z");

        raf.current = requestAnimationFrame(tick);
        return;
      }

      if (elapsed < 5.0) {
        // State = waiting
        if (gameStateRef.current !== "waiting") {
          setGameState("waiting");
          gameStateRef.current = "waiting";
        }
        
        const currentCountdown = 5.0 - elapsed;
        setCountdown(currentCountdown);

        // Hide plane & reset path in DOM
        if (planeGroupRef.current) {
          planeGroupRef.current.style.display = "none";
        }
        pathLineRef.current?.setAttribute("d", "M 5,95");
        pathFillRef.current?.setAttribute("d", "M 5,95 Z");
        
        // Display countdown in text
        if (multTextRef.current) {
          multTextRef.current.textContent = `Starts in ${currentCountdown.toFixed(1)}s`;
        }

      } else if (elapsed < 5.0 + crashFlightTime) {
        // State = flying
        if (gameStateRef.current !== "flying") {
          setGameState("flying");
          gameStateRef.current = "flying";
          playSound("start");
          startEngineSound();
          
          // Activate the bet if placed
          if (betPlacedRef.current) {
            activeBetRef.current = true;
            setActiveBet(true);
            localStorage.setItem("aviator_active_bet", "true");
          }
          setBetPlaced(false);
          betPlacedRef.current = false;
          localStorage.removeItem("aviator_bet_placed");
          setCashed(null);
          localStorage.removeItem("aviator_cashed");
        }

        const flightTime = elapsed - 5.0;
        const nm = 2 * Math.exp(0.07 * flightTime) - 1;
        updateEngineFrequency(nm);

        // Direct DOM update of multiplier text
        if (multTextRef.current) {
          multTextRef.current.textContent = `${nm.toFixed(2)}x`;
        }
        setMult(nm);

        // Simulate other players cashing out
        setLivePlayers((prev) => 
          prev.map((player) => {
            if (!player.hasCashedOut && Math.random() < 0.015 && nm > 1.2) {
              const cashoutAt = parseFloat(nm.toFixed(2));
              return {
                ...player,
                hasCashedOut: true,
                cashoutMult: cashoutAt,
                winAmount: Math.round(player.betAmount * cashoutAt)
              };
            }
            return player;
          })
        );

        // Compute flight progress & update path + plane in DOM
        const visualMaxMult = 5.0;
        const rawProgress = Math.min(1.0, (nm - 1) / (visualMaxMult - 1));
        const basePlaneX = 5 + rawProgress * 81;
        const basePlaneY = 92 - Math.pow(rawProgress, 1.2) * 68 + Math.sin(rawProgress * Math.PI * 4) * 3;

        // Generate dynamic path data
        let d = "M 5,95";
        const steps = 40;
        const phase = performance.now() / 150;
        for (let i = 1; i <= steps; i++) {
          const p = (i / steps);
          const x = 5 + p * (basePlaneX - 5);
          let y = 95 - Math.pow(p, 1.2) * (95 - basePlaneY);
          
          if (nm > 5.0) {
            const waveAmp = Math.pow(p, 1.8) * 1.5;
            const wave = Math.sin(p * Math.PI * 4 - phase) * waveAmp;
            y += wave;
          }
          d += ` L ${x.toFixed(1)},${y.toFixed(1)}`;
        }

        pathLineRef.current?.setAttribute("d", d);
        pathFillRef.current?.setAttribute("d", `${d} L ${basePlaneX.toFixed(1)},95 Z`);

        const planeX = basePlaneX;
        let planeY = basePlaneY;
        let planeRotation = -rawProgress * 35;

        if (nm > 5.0) {
          planeY = basePlaneY - Math.sin(phase) * 1.5;
          planeRotation = -35 + Math.cos(phase) * 5;
        } else {
          const bobbing = Math.sin(performance.now() / 120) * 1.2;
          planeY = basePlaneY + bobbing;
        }

        if (planeGroupRef.current) {
          planeGroupRef.current.style.display = "block";
          planeGroupRef.current.setAttribute("transform", `translate(${planeX.toFixed(2)}, ${planeY.toFixed(2)}) rotate(${planeRotation.toFixed(1)})`);
        }

        // Check auto cashout trigger
        const autoEnabled = autoCashoutEnabledRef.current;
        const autoMultVal = autoCashoutMultRef.current;
        
        if (activeBetRef.current && autoEnabled && nm >= autoMultVal && nm < currentCrashPointVal) {
          activeBetRef.current = false;
          const targetMult = autoMultVal;
          const winAmount = Math.round(amountRef.current * targetMult);
          
          (async () => {
            try {
              await api.games.aviatorCashout({
                amount: amountRef.current,
                multiplier: targetMult,
                win_amount: winAmount,
                is_auto: true,
              });
              setCashed(targetMult);
              localStorage.setItem("aviator_cashed", targetMult.toString());
              localStorage.setItem("aviator_active_bet", "false");
              setActiveBet(false);
              playSound("cashout");
              toast.success(`Auto Cashed Out ₹${winAmount}!`);
              queryClient.invalidateQueries({ queryKey: ["auth_user"] });
              queryClient.invalidateQueries({ queryKey: ["transactions"] });
            } catch (err: any) {
              toast.error(err.message || "Auto Cashout failed.");
            }
          })();
        }

      } else {
        // State = crashed
        if (gameStateRef.current !== "crashed") {
          setGameState("crashed");
          gameStateRef.current = "crashed";
          playSound("crash");
          stopEngineSound();
          activeBetRef.current = false;
          setActiveBet(false);
          localStorage.setItem("aviator_active_bet", "false");
          
          // Save history in list
          const finalCrash = parseFloat(currentCrashPointVal.toFixed(2));
          setHistoryList((prev) => [finalCrash, ...prev.slice(0, 10)]);
        }

        const localCrashTimer = elapsed - 5.0 - crashFlightTime;
        const crashProgress = Math.min(1.0, (currentCrashPointVal - 1) / (5.0 - 1));
        const basePlaneX = 5 + crashProgress * 81;
        const basePlaneY = 92 - Math.pow(crashProgress, 1.2) * 68 + Math.sin(crashProgress * Math.PI * 4) * 3;

        const planeX = basePlaneX + localCrashTimer * 35;
        const planeY = basePlaneY - localCrashTimer * 30;
        const planeRotation = -crashProgress * 35 - localCrashTimer * 10;

        if (planeGroupRef.current) {
          planeGroupRef.current.style.display = "block";
          planeGroupRef.current.setAttribute("transform", `translate(${planeX.toFixed(2)}, ${planeY.toFixed(2)}) rotate(${planeRotation.toFixed(1)})`);
        }

        if (multTextRef.current) {
          multTextRef.current.textContent = `${currentCrashPointVal.toFixed(2)}x`;
        }
      }

      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);
    initializeLivePlayers();

    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      stopEngineSound();
    };
  }, []);

  const handlePlaceBet = async () => {
    if (betPlaced || activeBet) return;

    const totalAvailable = (user?.balance || 0) + (user?.winnings_balance || 0);
    if (user && totalAvailable < amount) {
      toast.error("Insufficient balance to place bet.");
      return;
    }

    setPlacingBet(true);
    try {
      await api.games.aviatorBet({ amount, is_auto: autoCashoutEnabled });
      setBetPlaced(true);
      betPlacedRef.current = true;
      localStorage.setItem("aviator_bet_placed", "true");
      localStorage.setItem("aviator_amount", amount.toString());
      localStorage.setItem("aviator_auto_cashout_mult", autoCashoutMult.toString());
      localStorage.setItem("aviator_auto_cashout_enabled", autoCashoutEnabled ? "true" : "false");
      toast.success("Bet placed successfully for the upcoming round!");
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to place bet. Check balance.");
    } finally {
      setPlacingBet(false);
    }
  };

  const handleCancelBet = async () => {
    if (!betPlaced || activeBet) return;

    setPlacingBet(true);
    try {
      await api.games.aviatorCancel();
      setBetPlaced(false);
      betPlacedRef.current = false;
      localStorage.removeItem("aviator_bet_placed");
      localStorage.removeItem("aviator_amount");
      localStorage.removeItem("aviator_auto_cashout_mult");
      localStorage.removeItem("aviator_auto_cashout_enabled");
      toast.success("Bet canceled and refunded successfully!");
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to cancel bet.");
    } finally {
      setPlacingBet(false);
    }
  };

  const cashout = async () => {
    if (gameState !== "flying" || cashed !== null || !activeBet) return;
    
    setActiveBet(false);
    activeBetRef.current = false;
    setCashingOut(true);
    
    const finalMult = mult;
    const winAmount = Math.round(amount * finalMult);
    try {
      await api.games.aviatorCashout({
        amount,
        multiplier: finalMult,
        win_amount: winAmount,
        is_auto: autoCashoutEnabled,
      });
      setCashed(finalMult);
      localStorage.setItem("aviator_cashed", finalMult.toString());
      localStorage.setItem("aviator_active_bet", "false");
      playSound("cashout");
      toast.success(`Successfully cashed out ₹${winAmount}!`);
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (err: any) {
      setActiveBet(true);
      activeBetRef.current = true;
      toast.error(err.message || "Cashout failed.");
    } finally {
      setCashingOut(false);
    }
  };

  // Helper to build personal history
  const buildGameHistory = (txs: any[]) => {
    const list = [];
    const aviatorTx = txs.filter((t) => t.method === "Aviator");
    
    for (let i = 0; i < aviatorTx.length; i++) {
      const tx = aviatorTx[i];
      if (tx.type === "bet") {
        const winTx = aviatorTx[i - 1];
        if (winTx && winTx.type === "win" && winTx.details?.bet_amount == tx.amount) {
          list.push({
            id: tx.id,
            type: "win",
            amount: tx.amount,
            winAmount: winTx.amount,
            multiplier: winTx.details?.multiplier || (winTx.amount / tx.amount),
            created_at: tx.created_at,
            isAuto: tx.details?.is_auto || winTx.details?.is_auto || false,
          });
        } else {
          list.push({
            id: tx.id,
            type: "loss",
            amount: tx.amount,
            winAmount: 0,
            multiplier: null,
            created_at: tx.created_at,
            isAuto: tx.details?.is_auto || false,
          });
        }
      }
    }
    return list;
  };

  // Interpolated flight path center point
  // Starts at 14% width and 92% height (fully on-screen at bottom-left)
  const basePlaneX = 5 + 0 * 81; // initial
  const basePlaneY = 92 - Math.pow(0, 1.2) * 68 + Math.sin(0 * Math.PI * 4) * 3; // initial
  
  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader 
        title="Aviator" 
        subtitle="Live · 1,284 players" 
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
      <main className="space-y-4 px-4 pb-8 overflow-y-auto max-h-[85vh]">
        
        {/* Single Unified Game Card containing History, Canvas, and Bet Panel */}
        <div className="glass rounded-3xl p-3.5 space-y-3.5 shadow-2xl border border-white/10">
          {/* Previous round multipliers list */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {historyList.map((r, i) => (
              <span
                key={i}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  r >= 2 ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"
                }`}
              >
                {r.toFixed(2)}x
              </span>
            ))}
          </div>

          {/* Game Canvas container with Sunburst ray background */}
          <div 
            className="relative h-64 overflow-hidden rounded-2xl bg-neutral-950 border border-white/5 shadow-inner"
          style={{
            backgroundImage: "repeating-conic-gradient(from 5% 95% at 5% 95%, rgba(255,255,255,0.015) 0deg 15deg, transparent 15deg 30deg)"
          }}
        >
          {/* Dynamic SVG Red Flight Path */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="planeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(239, 68, 68, 0.45)" />
                <stop offset="100%" stopColor="rgba(239, 68, 68, 0.0)" />
              </linearGradient>
            </defs>

            {/* Flight Path Gradient Underfill (direct DOM updated) */}
            <path
              ref={pathFillRef}
              d="M 5,95 Z"
              fill="url(#planeAreaGrad)"
              className="transition-all duration-75"
            />

            {/* Flight Path Red Stroke Line (direct DOM updated) */}
            <path
              ref={pathLineRef}
              d="M 5,95"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="transition-all duration-75"
            />

            {/* Vertical grid lines that scroll when high multiplier */}
            {Array.from({ length: 7 }).map((_, i) => {
              const gridOffset = mult > 5.0 ? ((mult - 5.0) * 15) % 20 : 0;
              const x = i * 20 - gridOffset;
              return (
                <line
                  key={i}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={95}
                  stroke="rgba(255,255,255,0.03)"
                  strokeWidth="0.5"
                />
              );
            })}

            {/* Bottom Axis Line with Ticks */}
            <line x1="0" y1="95" x2="100" y2="95" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
            {Array.from({ length: 12 }).map((_, i) => {
              const tickOffset = mult > 5.0 ? ((mult - 5.0) * 15) % 10 : 0;
              const cx = i * 10 - tickOffset;
              return <circle key={i} cx={cx} cy="95" r="0.8" fill="rgba(255,255,255,0.4)" />;
            })}

            {/* Plane Icon (direct DOM transform updated, hidden by default in waiting state) */}
            <g 
              ref={planeGroupRef}
              transform="translate(5, 92) rotate(0)"
              className="transition-all duration-75"
              style={{ display: "none" }}
            >
              <circle r="4" fill="#ef4444" opacity="0.6" className="animate-ping" />
              {/* Custom Retro Propeller Stunt Plane SVG, scaled down to 0.45 and translated locally to center it exactly */}
              <g 
                transform="scale(0.45) translate(-15, -10)" 
                fill="#ef4444" 
                className="filter drop-shadow-[0_0_12px_#ef4444]"
              >
                {/* Propeller Oval Spin effect */}
                <ellipse cx="28" cy="10" rx="1" ry="7" fill="#ef4444" opacity="0.8" className="animate-pulse" />
                
                {/* Nose Propeller cap */}
                <path d="M26,8 C27.5,8 27.5,12 26,12 Z" />
                
                {/* Fuselage / Main Body */}
                <path d="M 2,11 C 2,11 6,6 12,6 C 18,6 26,8.5 26,10 C 26,11.5 18,14 12,14 C 6,14 2,11 2,11 Z" />
                
                {/* Cockpit Canopy */}
                <path d="M 12,7 C 12,7 13.5,3.5 16,3.5 C 18.5,3.5 20,7 20,7 Z" fill="#ffffff" opacity="0.25" />
                <path d="M 12,7 C 12,7 13.5,3.5 16,3.5 C 18.5,3.5 20,7 20,7 Z" stroke="#ef4444" strokeWidth="0.8" fill="none" />
                
                {/* Tail fin (Stabilizer) */}
                <path d="M 5,11 L 0,4 C -1.5,2 0.5,2 1.5,4 L 5.5,9.5 Z" />
                
                {/* Rear horizontal stabilizer */}
                <path d="M 3,11 L 0,14 C -0.8,14.8 -1.5,14 -1,13 L 2,10.5 Z" />
                
                {/* Lower Wing */}
                <path d="M 11.5,12.5 L 9.5,18.5 C 9.2,19.2 11,19.2 11.8,18.5 L 15,12.5 Z" />
                
                {/* Upper Wing */}
                <path d="M 13.5,7.5 L 17.5,1.5 C 17.8,0.8 19.5,0.8 19,2 L 16,7.5 Z" />
                
                {/* "X" emblem on stunt wing/fuselage */}
                <text x="16.5" y="11.5" fontSize="4.2" fontWeight="900" fill="#000000" textAnchor="middle" fontFamily="sans-serif">X</text>
              </g>
            </g>
          </svg>

          {/* Game Information Overlay */}
          <div className="absolute inset-0 grid place-items-center z-10">
            <div className="text-center">
              {gameState === "waiting" && (
                <div>
                  <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest animate-pulse">Waiting for next round</p>
                  <p className="text-4xl font-extrabold mt-1 text-white">
                    Starts in {countdown.toFixed(1)}s
                  </p>
                </div>
              )}

              {(gameState === "flying" || gameState === "crashed") && (
                <div className="flex flex-col items-center">
                  <p 
                    ref={multTextRef}
                    className={`text-7xl font-extrabold tracking-tight select-none filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] ${
                      gameState === "crashed" ? "text-red-500" : "text-white animate-tick"
                    }`}
                  >
                    {mult.toFixed(2)}x
                  </p>
                  {gameState === "flying" && cashed !== null && (
                    <p className="mt-2 text-xs font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full backdrop-blur-sm shadow-md">
                      Cashed out at {cashed.toFixed(2)}x
                    </p>
                  )}
                  {gameState === "crashed" && (
                    <p className="mt-1 text-xs font-bold uppercase tracking-widest text-red-500">Flew away</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-bold backdrop-blur z-10">
            <Users size={11} /> 1,284
          </div>
        </div>


          {/* Bet panel (direct child of unified container) */}
          <div className="pt-3.5 border-t border-white/5">
            <div className="flex justify-between items-center mb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Bet amount</p>
            {betPlaced && (
              <span className="text-[10px] bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-full px-2 py-0.5 font-bold">
                Next Round Bet Pending
              </span>
            )}
            {activeBet && (
              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full px-2 py-0.5 font-bold">
                In-Play Active Bet
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button 
              onClick={() => setAmount((a) => {
                const val = Math.max(10, a - 10);
                amountRef.current = val;
                return val;
              })} 
              disabled={betPlaced || activeBet}
              className="glass-strong grid h-11 w-11 place-items-center rounded-2xl disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <Minus size={16} />
            </button>
            <div className="flex-1 rounded-2xl bg-black/25 py-2 px-3 text-center flex items-center justify-center gap-0.5">
              <span className="text-xl font-extrabold text-white/50 select-none">₹</span>
              <input
                type="number"
                min="10"
                value={amount || ""}
                disabled={betPlaced || activeBet}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  const parsed = isNaN(val) ? 0 : val;
                  setAmount(parsed);
                  amountRef.current = parsed;
                }}
                onBlur={() => {
                  if (amount < 10) {
                    setAmount(10);
                    amountRef.current = 10;
                  }
                }}
                className="w-full bg-transparent text-center text-xl font-extrabold text-white focus:outline-none border-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-40"
              />
            </div>
            <button 
              onClick={() => setAmount((a) => {
                const val = a + 10;
                amountRef.current = val;
                return val;
              })} 
              disabled={betPlaced || activeBet}
              className="glass-strong grid h-11 w-11 place-items-center rounded-2xl disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <Plus size={16} />
            </button>
          </div>
          <div className="mt-3 flex gap-2">
            {[100, 250, 500, 1000].map((v) => (
              <button 
                key={v} 
                onClick={() => {
                  setAmount(v);
                  amountRef.current = v;
                }} 
                disabled={betPlaced || activeBet}
                className="flex-1 rounded-xl bg-white/5 py-2 text-[11px] font-bold disabled:opacity-30 disabled:pointer-events-none transition"
              >
                ₹{v}
              </button>
            ))}
          </div>

          {/* Auto Cashout Controls */}
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <input 
                type="checkbox"
                id="auto-cashout-toggle"
                checked={autoCashoutEnabled}
                disabled={betPlaced || activeBet}
                onChange={(e) => {
                  setAutoCashoutEnabled(e.target.checked);
                  autoCashoutEnabledRef.current = e.target.checked;
                }}
                className="w-4 h-4 rounded border-white/10 text-rose-500 focus:ring-rose-500 bg-neutral-900 focus:ring-offset-0 focus:ring-0 accent-rose-500 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
              />
              <label htmlFor="auto-cashout-toggle" className="text-xs font-bold text-neutral-300 cursor-pointer select-none">
                Auto Cash Out
              </label>
            </div>
            
            {autoCashoutEnabled && (
              <div className="flex items-center gap-1.5 bg-black/45 rounded-xl px-2.5 py-1 border border-white/5 shadow-inner">
                <button 
                  onClick={() => setAutoCashoutMult((m) => {
                    const val = parseFloat(Math.max(1.01, m - 0.1).toFixed(2));
                    autoCashoutMultRef.current = val;
                    return val;
                  })}
                  disabled={betPlaced || activeBet}
                  className="text-neutral-400 hover:text-white px-1 font-bold text-sm transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  -
                </button>
                <input 
                  type="number"
                  step="0.01"
                  min="1.01"
                  value={autoCashoutMult}
                  disabled={betPlaced || activeBet}
                  onChange={(e) => {
                    const val = parseFloat(parseFloat(e.target.value).toFixed(2)) || 1.01;
                    setAutoCashoutMult(val);
                    autoCashoutMultRef.current = val;
                  }}
                  className="w-12 bg-transparent text-center text-xs font-black text-rose-400 focus:outline-none p-0 border-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-40"
                />
                <span className="text-[10px] font-bold text-rose-400/70 select-none">x</span>
                <button 
                  onClick={() => setAutoCashoutMult((m) => {
                    const val = parseFloat((m + 0.1).toFixed(2));
                    autoCashoutMultRef.current = val;
                    return val;
                  })}
                  disabled={betPlaced || activeBet}
                  className="text-neutral-400 hover:text-white px-1 font-bold text-sm transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  +
                </button>
              </div>
            )}
          </div>
 
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              onClick={betPlaced ? handleCancelBet : handlePlaceBet}
              disabled={(gameState === "flying" || activeBet || placingBet) && !betPlaced}
              className={`rounded-2xl py-3.5 text-sm font-bold glow-primary disabled:opacity-30 transition-all ${
                betPlaced 
                  ? "bg-rose-600 hover:bg-rose-700 text-white" 
                  : "gradient-primary text-primary-foreground"
              }`}
            >
              {placingBet ? "Placing..." : betPlaced ? "Cancel Bet" : activeBet ? "In Round" : "Place Bet"}
            </button>
            <button
              onClick={cashout}
              disabled={gameState !== "flying" || !activeBet || cashed !== null || cashingOut}
              className="gradient-danger flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-30"
            >
              <Zap size={16} />{" "}
              {cashingOut
                ? "Cashing..."
                : cashed !== null
                  ? "Cashed Out"
                  : gameState === "flying" && activeBet
                    ? `Cash Out ₹${Math.round(amount * mult)}`
                    : "Cash Out"}
            </button>
          </div>
        </div>
      </div>

        {/* Tabbed Betting Logs/History Panel */}
        <div className="mt-4">
          <div className="flex gap-2 border-b border-white/5 pb-2 mb-3">
            <button 
              onClick={() => setActiveTab("all")} 
              className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                activeTab === "all" ? "bg-white/10 text-white" : "text-muted-foreground hover:text-white"
              }`}
            >
              All Bets
            </button>
            <button 
              onClick={() => setActiveTab("my")} 
              className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                activeTab === "my" ? "bg-white/10 text-white" : "text-muted-foreground hover:text-white"
              }`}
            >
              My Bets
            </button>
          </div>

          {activeTab === "all" ? (
            <div className="glass rounded-3xl p-4 max-h-60 overflow-y-auto space-y-3">
              <div className="grid grid-cols-3 text-[10px] uppercase font-bold text-muted-foreground border-b border-white/5 pb-1">
                <span>User</span>
                <span>Bet</span>
                <span className="text-right">Win</span>
              </div>
              {livePlayers.length > 0 ? (
                livePlayers.map((player, idx) => (
                  <div key={idx} className="grid grid-cols-3 items-center text-xs border-b border-white/5 pb-2 last:border-b-0 last:pb-0">
                    <span className="font-medium text-white/80">{player.username}</span>
                    <span className="font-bold text-muted-foreground">₹{player.betAmount}</span>
                    <span className="text-right font-black">
                      {player.hasCashedOut ? (
                        <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                          {player.cashoutMult}x (+₹{player.winAmount})
                        </span>
                      ) : gameState === "crashed" ? (
                        <span className="text-rose-400">Lost</span>
                      ) : (
                        <span className="text-yellow-400/70 animate-pulse">Playing</span>
                      )}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-center text-muted-foreground py-4">Waiting for players...</p>
              )}
            </div>
          ) : (
            <div className="glass rounded-3xl p-4 max-h-60 overflow-y-auto space-y-3">
              {(() => {
                const fullHistory = transactions ? buildGameHistory(transactions) : [];
                const pageSize = 30;
                const totalPages = Math.ceil(fullHistory.length / pageSize) || 1;
                const startIndex = (myBetsPage - 1) * pageSize;
                const paginatedHistory = fullHistory.slice(startIndex, startIndex + pageSize);

                return (
                  <>
                    {paginatedHistory.length > 0 ? (
                      paginatedHistory.map((item) => (
                        <div key={item.id} className="flex items-center justify-between border-b border-white/5 pb-2.5 last:border-b-0 last:pb-0">
                          <div className="flex items-center gap-3">
                            <div className={`grid h-8 w-8 place-items-center rounded-xl ${
                              item.type === "win" ? "bg-emerald-500/10 border border-emerald-500/30" : "bg-rose-500/10 border border-rose-500/30"
                            }`}>
                              <Plane size={15} className={item.type === "win" ? "text-emerald-400" : "text-rose-400"} />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-white">₹{item.amount}</p>
                                {item.isAuto && (
                                  <span className="text-[8px] bg-rose-500/10 border border-rose-500/30 text-rose-400 font-extrabold px-1 rounded-sm select-none">
                                    AUTO
                                  </span>
                                )}
                              </div>
                              <p className="text-[9px] text-muted-foreground">{new Date(item.created_at).toLocaleString()}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            {item.type === "win" ? (
                              <>
                                <p className="text-xs font-black text-emerald-400">+₹{item.winAmount}</p>
                                <p className="text-[9px] font-bold text-emerald-500">{Number(item.multiplier).toFixed(2)}x</p>
                              </>
                            ) : (
                              <>
                                <p className="text-xs font-bold text-rose-400">₹0</p>
                                <p className="text-[9px] text-rose-500/80">Flew Away</p>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-center text-muted-foreground py-4">No recent bets placed on Aviator yet.</p>
                    )}

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between border-t border-white/5 pt-3 mt-2">
                        <button
                          disabled={myBetsPage === 1}
                          onClick={() => setMyBetsPage((p) => Math.max(1, p - 1))}
                          className="glass px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-300 disabled:opacity-30 disabled:pointer-events-none hover:text-white transition"
                        >
                          Previous
                        </button>
                        <span className="text-xs font-bold text-muted-foreground select-none">
                          Page {myBetsPage} of {totalPages}
                        </span>
                        <button
                          disabled={myBetsPage === totalPages}
                          onClick={() => setMyBetsPage((p) => Math.min(totalPages, p + 1))}
                          className="glass px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-300 disabled:opacity-30 disabled:pointer-events-none hover:text-white transition"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
