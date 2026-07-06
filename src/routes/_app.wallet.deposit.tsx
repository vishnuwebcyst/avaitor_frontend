import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, CreditCard, Landmark, Smartphone, Wallet, Upload, Calendar } from "lucide-react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/wallet/deposit")({
  head: () => ({ meta: [{ title: "Deposit — NeonPlay" }] }),
  component: Deposit,
});

const methods = [
  { key: "upi", label: "UPI", Icon: Smartphone, sub: "Instant · No fees" },
  { key: "bank", label: "Net Banking", Icon: Landmark, sub: "All banks" },
];

function Deposit() {
  const nav = useNavigate();
  const [amount, setAmount] = useState(2000);
  const [method, setMethod] = useState("upi");
  const [utr, setUtr] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Fetch admin configured manual payment details
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings()
  });

  const depositMin = settings?.deposit_min ?? 2000;
  const depositMax = settings?.deposit_max ?? 500000;
  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount < depositMin || amount > depositMax) {
      toast.error(`Deposit amount must be between ₹${depositMin} and ₹${depositMax}`);
      return;
    }
    if (!utr.trim()) {
      toast.error("Please enter your UTR / Transaction Reference ID.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("amount", amount.toString());
      formData.append("method", method);
      formData.append("reference_id", utr);
      if (screenshot) {
        formData.append("screenshot", screenshot);
      }

      await api.wallet.deposit(formData);
      setDone(true);
      toast.success("Deposit request logged! Waiting for verification.");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit deposit. Ensure today is a valid deposit day.");
    } finally {
      setSubmitting(false);
    }
  };

  if (settings && settings.deposit_days && !settings.deposit_days.includes(currentDay)) {
    return (
      <div className="app-shell flex flex-col">
        <ScreenHeader title="Deposit Money" back="/wallet" />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="glass rounded-3xl p-8 border border-white/10 bg-white/5 flex flex-col items-center max-w-sm w-full space-y-6 shadow-2xl relative overflow-hidden">
            {/* Glow effect inside card */}
            <div className="absolute -top-12 -left-12 h-32 w-32 rounded-full bg-[color:var(--primary)] opacity-15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 h-32 w-32 rounded-full bg-[color:var(--neon-2)] opacity-15 blur-3xl pointer-events-none" />
            
            <div className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-tr from-rose-500/25 to-red-500/25 text-rose-400 border border-rose-500/30 shadow-lg">
              <Calendar size={40} className="stroke-[1.5]" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">Deposits Closed Today</h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Deposits are closed on <strong className="text-rose-400 font-semibold">{currentDay}</strong>. 
                Please request on our active days.
              </p>
            </div>

            <div className="w-full bg-black/25 rounded-2xl p-4 border border-white/5 space-y-1.5 text-left">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Deposit Schedule</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                  const isOpen = settings.deposit_days.includes(day);
                  return (
                    <span 
                      key={day} 
                      className={`text-[9px] font-bold px-2.5 py-1 rounded-lg border ${
                        isOpen 
                          ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400" 
                          : "bg-white/5 border-white/5 text-muted-foreground/30 line-through"
                      }`}
                    >
                      {day.substring(0, 3)}
                    </span>
                  );
                })}
              </div>
            </div>

            <button 
              onClick={() => nav({ to: "/wallet" })} 
              className="gradient-primary w-full rounded-2xl py-3.5 text-xs font-bold text-primary-foreground glow-primary transition-all active:scale-95 cursor-pointer"
            >
              Back to Wallet
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="app-shell flex flex-col">
        <ScreenHeader title="Deposit" back="/wallet" />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full gradient-primary text-primary-foreground animate-pulse-glow">
            <CheckCircle2 size={40} />
          </div>
          <h1 className="mt-6 text-2xl font-extrabold">Request Submitted</h1>
          <p className="mt-2 text-sm text-muted-foreground">₹{amount} deposit under verification. UTR: {utr}</p>
          <button onClick={() => nav({ to: "/home" })} className="gradient-primary mt-8 w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const paymentInfo = settings?.manual_payment_details;

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader 
        title="Deposit Money" 
        back="/wallet" 
        right={
          <Link to="/history" search={{ tab: "Deposits" }} className="glass px-3 py-1.5 rounded-xl text-xs font-bold text-[color:var(--primary)] shadow-sm">
            History
          </Link>
        }
      />
      <main className="space-y-5 px-4 pb-8 overflow-y-auto max-h-[85vh]">
        <div className="glass rounded-3xl p-5 text-center">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Enter amount</p>
          <div className="mt-2 flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-muted-foreground">₹</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-40 bg-transparent text-center text-4xl font-black outline-none"
            />
          </div>
          <div className="mt-3 flex justify-center gap-2">
            {[2000, 5000, 10000, 50000].map((v) => (
              <button key={v} onClick={() => setAmount(v)} className="rounded-full bg-white/5 px-3 py-1.5 text-[11px] font-bold">+₹{v}</button>
            ))}
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">Min: ₹{depositMin} · Max: ₹{depositMax} · Open: {settings?.deposit_days?.map(d => d.substring(0, 3)).join(", ")}</div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Payment method</p>
          <div className="space-y-2">
            {methods.map(({ key, label, Icon, sub }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMethod(key)}
                className={`glass flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ${method === key ? "ring-2 ring-[color:var(--ring)]" : ""}`}
              >
                <div className="grid h-10 w-10 place-items-center rounded-xl gradient-neon text-white">
                  <Icon size={18}/>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{label}</p>
                  <p className="text-[11px] text-muted-foreground">{sub}</p>
                </div>
                <div className={`h-4 w-4 rounded-full border-2 ${method === key ? "border-[color:var(--primary)] bg-[color:var(--primary)]" : "border-white/30"}`} />
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic manual collection bank/UPI details */}
        <div className="glass rounded-2xl p-4 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Transfer funds to:</p>
          {method === "upi" ? (
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground">UPI ID</span>
              <p className="text-sm font-extrabold text-foreground select-all bg-black/30 p-2 rounded-xl border border-white/5">{paymentInfo?.upi_id || "payment@merchant"}</p>
            </div>
          ) : (
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground">Bank Account Details</span>
              <pre className="text-xs font-mono text-foreground bg-black/30 p-3 rounded-xl border border-white/5 whitespace-pre-wrap">{paymentInfo?.bank_details || "Loading bank details..."}</pre>
            </div>
          )}
        </div>

        {/* Manual Verification UTR and Screenshot Upload Fields */}
        <form onSubmit={handleDepositSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Transaction UTR / Reference ID</span>
            <input
              type="text"
              placeholder="Enter 12-digit UTR number"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              className="glass w-full rounded-2xl px-4 py-3.5 text-sm text-foreground outline-none border border-white/10 focus:border-[color:var(--primary)]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Payment Screenshot (Optional)</span>
            {screenshot ? (
              <div className="relative rounded-2xl overflow-hidden border border-white/10 max-h-40 bg-black/40 flex items-center justify-center p-2">
                <img 
                  src={URL.createObjectURL(screenshot)} 
                  alt="Screenshot preview" 
                  className="max-h-36 object-contain rounded-xl"
                />
                <button 
                  type="button" 
                  onClick={() => setScreenshot(null)} 
                  className="absolute top-2 right-2 bg-black/60 text-white rounded-full px-2 py-1 hover:bg-black text-[10px] font-bold"
                >
                  Remove
                </button>
              </div>
            ) : (
              <label className="glass flex flex-col items-center justify-center border-dashed border-2 border-white/20 rounded-2xl p-4 cursor-pointer hover:bg-white/5">
                <Upload size={20} className="text-muted-foreground" />
                <span className="mt-2 text-xs font-medium text-foreground">
                  Choose receipt screenshot...
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setScreenshot(e.target.files ? e.target.files[0] : null)}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="gradient-primary w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-50"
          >
            {submitting ? "Submitting..." : `Deposit ₹${amount}`}
          </button>
        </form>
      </main>
    </div>
  );
}
