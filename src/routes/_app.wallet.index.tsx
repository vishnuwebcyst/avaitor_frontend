import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, ArrowRight, ShieldCheck, TrendingUp, TrendingDown } from "lucide-react";
import { TopBar } from "../components/app/TopBar";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export const Route = createFileRoute("/_app/wallet/")({
  head: () => ({ meta: [{ title: "Wallet — NeonPlay" }] }),
  component: Wallet,
});

function Wallet() {
  // Fetch dynamic user data
  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser()
  });

  // Fetch transactions list
  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => api.wallet.getTransactions()
  });

  const promoBalance = user?.balance ?? 0.00;
  const winningsBalance = user?.winnings_balance ?? 0.00;

  // Calculate sum of successful deposits and withdrawals
  const totalDeposits = transactions
    ? transactions
        .filter(t => t.type === 'deposit' && t.status === 'success')
        .reduce((sum, t) => sum + Number(t.amount), 0)
    : 0.00;

  const totalWithdrawals = transactions
    ? transactions
        .filter(t => t.type === 'withdraw' && t.status === 'success')
        .reduce((sum, t) => sum + Number(t.amount), 0)
    : 0.00;

  const txList = transactions || [];

  return (
    <>
      <TopBar />
      <main className="space-y-5 px-4 pb-8">
        
        {/* Dynamic Dual Wallet grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* Winnings Wallet */}
          <div className="glass relative overflow-hidden rounded-[28px] p-5 border border-emerald-500/10 shadow-lg bg-gradient-to-b from-emerald-500/5 to-transparent">
            <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-emerald-500/10 blur-xl pointer-events-none" />
            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Winnings Wallet</p>
            <p className="text-[9px] text-muted-foreground mt-0.5">Withdrawable</p>
            <p className="mt-2 text-xl font-black text-white">₹{winningsBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <Link to="/wallet/withdraw" className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-neutral-950 py-2 text-xs font-black hover:scale-[1.02] active:scale-[0.98] transition shadow-md">
              <ArrowUpFromLine size={13} /> Withdraw
            </Link>
          </div>

          {/* Promo/Deposit Wallet */}
          <div className="glass relative overflow-hidden rounded-[28px] p-5 border border-amber-500/10 shadow-lg bg-gradient-to-b from-amber-500/5 to-transparent">
            <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-amber-500/10 blur-xl pointer-events-none" />
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-500">Promo & Deposit</p>
            <p className="text-[9px] text-muted-foreground mt-0.5">Play-only</p>
            <p className="mt-2 text-xl font-black text-white">₹{promoBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <Link to="/wallet/deposit" className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-white text-neutral-950 py-2 text-xs font-black hover:scale-[1.02] active:scale-[0.98] transition shadow-md">
              <ArrowDownToLine size={13} /> Deposit
            </Link>
          </div>
        </div>

        {/* Small stats banner */}
        <div className="glass rounded-2xl p-3 px-4 flex items-center justify-between text-[10px] font-bold text-muted-foreground border border-white/5">
          <span className="flex items-center gap-1"><TrendingUp size={11} className="text-emerald-400"/> Lifetime Deposits: <b className="text-white">₹{totalDeposits.toLocaleString("en-IN")}</b></span>
          <span className="h-3 w-[1px] bg-white/10" />
          <span className="flex items-center gap-1"><TrendingDown size={11} className="text-rose-400"/> Lifetime Withdrawals: <b className="text-white">₹{totalWithdrawals.toLocaleString("en-IN")}</b></span>
        </div>

        {/* Wallet Analytics / Asset Allocation */}
        {(() => {
          const totalBalance = promoBalance + winningsBalance;
          const winningsPct = totalBalance > 0 ? (winningsBalance / totalBalance) * 100 : 50;
          const promoPct = totalBalance > 0 ? (promoBalance / totalBalance) * 100 : 50;

          // SVG parameters
          const strokeWidth = 6;
          const radius = 15.91549430918954;

          return (
            <div className="glass rounded-[28px] p-5 border border-white/5 shadow-lg space-y-4 bg-gradient-to-b from-white/[0.01] to-transparent">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-wider text-white">Wallet Allocation</h2>
                  <p className="text-[9px] text-muted-foreground mt-0.5">Asset ratio of current balance</p>
                </div>
                <div className="text-right">
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-muted-foreground">Total Assets</span>
                  <p className="text-sm font-black text-white">₹{totalBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                {/* SVG Donut Chart */}
                <div className="relative h-20 w-20 flex-shrink-0">
                  <svg viewBox="0 0 42 42" className="h-full w-full transform -rotate-90">
                    {/* Background track */}
                    <circle
                      cx="21"
                      cy="21"
                      r={radius}
                      fill="transparent"
                      stroke="rgba(255, 255, 255, 0.05)"
                      strokeWidth={strokeWidth}
                    />
                    {/* Winnings slice */}
                    <circle
                      cx="21"
                      cy="21"
                      r={radius}
                      fill="transparent"
                      stroke="#10b981" // emerald-500
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${winningsPct} ${100 - winningsPct}`}
                      strokeDashoffset="0"
                      className="transition-all duration-1000 ease-out"
                    />
                    {/* Promo slice */}
                    <circle
                      cx="21"
                      cy="21"
                      r={radius}
                      fill="transparent"
                      stroke="#f59e0b" // amber-500
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${promoPct} ${100 - promoPct}`}
                      strokeDashoffset={-winningsPct}
                      className="transition-all duration-1000 ease-out"
                    />
                  </svg>
                  {/* Center percentage label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs font-black text-white">
                      {totalBalance > 0 ? Math.round((winningsBalance / totalBalance) * 100) : 0}%
                    </span>
                    <span className="text-[6px] font-bold text-emerald-400 uppercase tracking-widest leading-none">Win Ratio</span>
                  </div>
                </div>

                {/* Legend with details */}
                <div className="flex-1 space-y-2 text-[10px] font-bold">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-neutral-300">Winnings Wallet</span>
                    </div>
                    <div className="text-right">
                      <p className="text-white">₹{winningsBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      <p className="text-[8px] text-muted-foreground font-normal">{totalBalance > 0 ? Math.round(winningsPct) : 0}% of total</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/5 pt-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      <span className="text-neutral-300">Promo & Bonus</span>
                    </div>
                    <div className="text-right">
                      <p className="text-white">₹{promoBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                      <p className="text-[8px] text-muted-foreground font-normal">{totalBalance > 0 ? Math.round(promoPct) : 0}% of total</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* KYC Verification Status banner */}
        <Link to="/kyc" className="glass flex items-center gap-3 rounded-2xl p-4 border border-white/5 hover:bg-white/[0.02] transition">
          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-neutral-900 ${
            user?.kyc_status === 'approved' ? 'gradient-primary' : 
            user?.kyc_status === 'pending' ? 'bg-amber-400' :
            user?.kyc_status === 'rejected' ? 'bg-rose-500 text-white animate-pulse' : 'bg-white/10 text-white'
          }`}>
            <ShieldCheck size={18}/>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black uppercase tracking-wider text-white">
              {user?.kyc_status === 'approved' ? 'KYC Status: Verified' :
               user?.kyc_status === 'pending' ? 'KYC Status: Pending Review' :
               user?.kyc_status === 'rejected' ? 'KYC Status: Rejected' : 'Complete KYC Verification'}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
              {user?.kyc_status === 'approved' ? 'Unlimited withdrawals unlocked.' :
               user?.kyc_status === 'pending' ? 'Our agents are currently verifying your documents.' :
               user?.kyc_status === 'rejected' ? 'Verification rejected. Tap to resubmit details.' : 'Verification is required to submit withdrawal requests.'}
            </p>
          </div>
          {user?.kyc_status !== 'approved' && <ArrowRight size={14} className="text-muted-foreground" />}
        </Link>

        <section>
          <h2 className="mb-2 text-sm font-bold">Recent Transactions</h2>
          <div className="space-y-2">
            {txList.length > 0 ? (
              txList.slice(0, 5).map((r) => (
                <TxRow 
                  key={r.id} 
                  t={r.type} 
                  a={Number(r.amount)} 
                  m={r.method || 'System'} 
                  d={new Date(r.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' · ' + new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} 
                  s={r.status} 
                />
              ))
            ) : (
              <div className="glass text-center p-6 rounded-2xl text-xs text-muted-foreground">
                No transactions completed yet.
              </div>
            )}
          </div>
          <Link to="/history" className="mt-3 block text-center text-[11px] font-semibold text-[color:var(--neon)]">View all →</Link>
        </section>
      </main>
    </>
  );
}

function TxRow({ t, a, m, d, s }: { t: string; a: number; m: string; d: string; s: string }) {
  const positive = t === "deposit" || t === "win" || t === "bonus" || t === "referral";
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-3">
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${positive ? "gradient-primary text-primary-foreground" : "gradient-danger text-white"}`}>
        {positive ? <ArrowDownToLine size={16}/> : <ArrowUpFromLine size={16}/>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold capitalize">{t} · {m}</p>
        <p className="text-[11px] text-muted-foreground">{d}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-extrabold ${positive ? "text-[color:var(--primary)]" : "text-foreground"}`}>{positive ? "+" : "-"}₹{a}</p>
        <p className={`text-[10px] ${s === "pending" ? "text-[color:var(--warning)]" : s === "failed" ? "text-red-400" : "text-muted-foreground"}`}>{s}</p>
      </div>
    </div>
  );
}
