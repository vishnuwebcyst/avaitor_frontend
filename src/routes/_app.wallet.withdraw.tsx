import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Clock3, Landmark, Smartphone, Calendar } from "lucide-react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/wallet/withdraw")({
  head: () => ({ meta: [{ title: "Withdraw — NeonPlay" }] }),
  component: Withdraw,
});

function Withdraw() {
  const nav = useNavigate();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(500);
  const [amountInitialized, setAmountInitialized] = useState(false);
  const [method, setMethod] = useState<"upi" | "bank">("upi");
  
  // Custom inputs for target account details
  const [upiTarget, setUpiTarget] = useState("");
  const [bankNum, setBankNum] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [bankHolder, setBankHolder] = useState("");
  
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Fetch dynamic balance
  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser()
  });

  // Fetch admin settings for withdrawal day configuration
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings()
  });

  const balance = user?.winnings_balance ?? 0.00;
  const allowedWdDays = settings?.withdrawal_days ?? ["Friday"];
  const withdrawalMin = settings?.withdrawal_min ?? 500;
  const withdrawalMax = settings?.withdrawal_max ?? 50000;
  const requireKyc = settings?.withdrawal_require_kyc ?? 1;
  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  // Initialize amount with min withdrawal limit when settings load
  if (settings?.withdrawal_min !== undefined && !amountInitialized) {
    setAmount(settings.withdrawal_min);
    setAmountInitialized(true);
  }

  const handleWithdrawalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireKyc === 1 && user?.kyc_status !== 'approved') {
      toast.error("Withdrawals are locked until KYC is approved.");
      return;
    }
    if (amount < withdrawalMin || amount > withdrawalMax) {
      toast.error(`Please enter amount between ₹${withdrawalMin} and ₹${withdrawalMax}.`);
      return;
    }
    if (amount > balance) {
      toast.error("Insufficient winnings balance.");
      return;
    }

    let accountDetails = "";
    if (method === "upi") {
      if (!upiTarget.trim()) {
        toast.error("Please enter your UPI ID.");
        return;
      }
      accountDetails = `UPI ID: ${upiTarget}`;
    } else {
      if (!bankNum.trim() || !bankIfsc.trim() || !bankHolder.trim()) {
        toast.error("Please fill in all bank details.");
        return;
      }
      accountDetails = `A/C: ${bankNum} · IFSC: ${bankIfsc} · Name: ${bankHolder}`;
    }

    setSubmitting(true);
    try {
      await api.wallet.withdraw({
        amount,
        method,
        account_details: accountDetails
      });
      // Invalidate balance query to trigger update
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      setSubmitted(true);
      toast.success("Withdrawal request logged successfully.");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit withdrawal.");
    } finally {
      setSubmitting(false);
    }
  };

  if (settings && settings.withdrawal_days && !settings.withdrawal_days.includes(currentDay)) {
    return (
      <div className="app-shell flex flex-col">
        <ScreenHeader title="Withdraw Money" back="/wallet" />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="glass rounded-3xl p-8 border border-white/10 bg-white/5 flex flex-col items-center max-w-sm w-full space-y-6 shadow-2xl relative overflow-hidden">
            {/* Glow effect inside card */}
            <div className="absolute -top-12 -left-12 h-32 w-32 rounded-full bg-[color:var(--primary)] opacity-15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 h-32 w-32 rounded-full bg-[color:var(--neon-2)] opacity-15 blur-3xl pointer-events-none" />
            
            <div className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-tr from-rose-500/25 to-red-500/25 text-rose-400 border border-rose-500/30 shadow-lg">
              <Calendar size={40} className="stroke-[1.5]" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">Withdrawals Closed Today</h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Withdrawal requests are closed on <strong className="text-rose-400 font-semibold">{currentDay}</strong>. 
                Please request on our active days.
              </p>
            </div>

            <div className="w-full bg-black/25 rounded-2xl p-4 border border-white/5 space-y-1.5 text-left">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Withdrawal Schedule</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                  const isOpen = settings.withdrawal_days.includes(day);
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

  if (submitted) {
    return (
      <div className="app-shell flex flex-col">
        <ScreenHeader title="Withdraw" back="/wallet" />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-full gradient-gold text-neutral-900 animate-pulse-glow">
            <Clock3 size={40} />
          </div>
          <h1 className="mt-6 text-2xl font-extrabold">Request Submitted</h1>
          <p className="mt-1 text-sm text-muted-foreground">₹{amount} withdrawal pending verification. Processing shortly.</p>
          <button onClick={() => nav({ to: "/history" })} className="gradient-primary mt-8 w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary">
            Track Status
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader 
        title="Withdraw Money" 
        back="/wallet" 
        right={
          <Link to="/history" search={{ tab: "Withdrawals" }} className="glass px-3 py-1.5 rounded-xl text-xs font-bold text-[color:var(--primary)] shadow-sm">
            History
          </Link>
        }
      />
      <main className="space-y-5 px-4 pb-8 overflow-y-auto max-h-[85vh]">
        {/* KYC Warning Box */}
        {requireKyc === 1 && user?.kyc_status !== 'approved' && (
          <div className="glass rounded-3xl p-5 border border-rose-500/20 bg-rose-500/5 text-rose-400 space-y-1.5">
            <p className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <span>⚠️ Withdrawals Locked</span>
            </p>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Your KYC verification status is currently <strong className="text-rose-300 font-bold uppercase">{user?.kyc_status || 'unsubmitted'}</strong>. Withdrawals are strictly blocked until your identity verification is approved.
            </p>
            <div className="pt-2">
              <Link to="/kyc" className="inline-block text-[10px] font-black text-rose-400 border border-rose-500/20 rounded-xl px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 transition shadow-inner">
                Complete KYC Verification
              </Link>
            </div>
          </div>
        )}

        <div className="glass rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">Available Winnings</span>
            <span className="text-sm font-extrabold text-emerald-400">₹{Number(balance).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="mt-3 rounded-2xl bg-black/25 p-4 text-center">
            <p className="text-[11px] text-muted-foreground">Amount</p>
            <div className="mt-1 flex items-center justify-center gap-1">
              <span className="text-2xl font-bold text-muted-foreground">₹</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                disabled={requireKyc === 1 && user?.kyc_status !== 'approved'}
                className="w-40 bg-transparent text-center text-4xl font-black outline-none disabled:opacity-30"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setMethod("upi")} className={`glass rounded-2xl p-4 text-left ${method === "upi" ? "ring-2 ring-[color:var(--ring)]" : ""}`}>
            <Smartphone size={20} className="text-[color:var(--neon)]" />
            <p className="mt-2 text-sm font-bold">UPI Transfer</p>
            <p className="text-[10px] text-muted-foreground">Any UPI app</p>
          </button>
          <button type="button" onClick={() => setMethod("bank")} className={`glass rounded-2xl p-4 text-left ${method === "bank" ? "ring-2 ring-[color:var(--ring)]" : ""}`}>
            <Landmark size={20} className="text-[color:var(--neon-2)]" />
            <p className="mt-2 text-sm font-bold">Bank Account</p>
            <p className="text-[10px] text-muted-foreground">IMPS / NEFT</p>
          </button>
        </div>

        {/* Dynamic target input fields based on chosen method */}
        <form onSubmit={handleWithdrawalSubmit} className="space-y-4">
          {method === "upi" ? (
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Enter UPI ID</span>
              <input
                type="text"
                placeholder="e.g. arjun@okhdfc"
                value={upiTarget}
                onChange={(e) => setUpiTarget(e.target.value)}
                className="glass w-full rounded-2xl px-4 py-3.5 text-sm text-foreground outline-none border border-white/10 focus:border-[color:var(--primary)]"
                required
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Account Holder Name</span>
                <input
                  type="text"
                  placeholder="Arjun Mehta"
                  value={bankHolder}
                  onChange={(e) => setBankHolder(e.target.value)}
                  className="glass w-full rounded-2xl px-4 py-3 text-sm text-foreground outline-none border border-white/10 focus:border-[color:var(--primary)]"
                  required
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Account Number</span>
                <input
                  type="text"
                  placeholder="e.g. 50100239485"
                  value={bankNum}
                  onChange={(e) => setBankNum(e.target.value)}
                  className="glass w-full rounded-2xl px-4 py-3 text-sm text-foreground outline-none border border-white/10 focus:border-[color:var(--primary)]"
                  required
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">IFSC Code</span>
                <input
                  type="text"
                  placeholder="e.g. HDFC0000210"
                  value={bankIfsc}
                  onChange={(e) => setBankIfsc(e.target.value)}
                  className="glass w-full rounded-2xl px-4 py-3 text-sm text-foreground outline-none border border-white/10 focus:border-[color:var(--primary)]"
                  required
                />
              </div>
            </div>
          )}

          <div className="glass rounded-2xl p-4 text-[11px] text-muted-foreground space-y-1">
            <p>• Allowed Withdrawal Days: <strong>{allowedWdDays.join(", ")} only</strong></p>
            <p>• Transaction Limits: <strong>₹{withdrawalMin} - ₹{withdrawalMax}</strong></p>
            <p>• Payout deduction fee: <strong>{settings?.withdrawal_deduction ?? 0}%</strong></p>
            <p>• Limit processing time: 2-3 hours normally</p>
          </div>

          <button
            type="submit"
            disabled={submitting || (requireKyc === 1 && user?.kyc_status !== 'approved')}
            className="gradient-primary w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-40 disabled:scale-100 cursor-pointer"
          >
            {submitting ? "Submitting..." : (requireKyc === 1 && user?.kyc_status !== 'approved') ? "Withdrawal Locked (KYC Needed)" : "Request Withdrawal"}
          </button>
        </form>
      </main>
    </div>
  );
}
