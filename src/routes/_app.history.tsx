import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { TopBar } from "../components/app/TopBar";
import { ArrowDownToLine, ArrowUpFromLine, Trophy, XCircle, Gift, Users, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export const Route = createFileRoute("/_app/history")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => {
    return {
      tab: (search.tab as string) || undefined,
    };
  },
  head: () => ({ meta: [{ title: "History — NeonPlay" }] }),
  component: History,
});

const tabs = ["All", "Games", "Deposits", "Withdrawals"] as const;
const PAGE_SIZE = 30;

function History() {
  const search = Route.useSearch();
  const [tab, setTab] = useState<(typeof tabs)[number]>((search.tab as any) || "All");

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Success" | "Pending" | "Failed">("All");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);

  // Reset pagination on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [tab, searchQuery, statusFilter]);

  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => api.wallet.getTransactions()
  });

  const txList = transactions || [];

  // Calculate stats
  const totalBets = txList
    .filter(t => t.type === 'bet')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalWon = txList
    .filter(t => t.type === 'win')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const betCount = txList.filter(t => t.type === 'bet').length;
  const winCount = txList.filter(t => t.type === 'win').length;
  const winRate = betCount > 0 ? Math.round((winCount / betCount) * 100) : 0;

  // Filter transactions based on selected tab, search query, and status filter
  const filteredTx = txList.filter(t => {
    // 1. Tab category filter
    let matchesTab = true;
    if (tab === "Games") matchesTab = (t.type === 'bet' || t.type === 'win');
    else if (tab === "Deposits") matchesTab = (t.type === 'deposit' || t.type === 'bonus' || t.type === 'referral');
    else if (tab === "Withdrawals") matchesTab = (t.type === 'withdraw');
    
    if (!matchesTab) return false;

    // 2. Status filter
    if (statusFilter !== "All") {
      const matchStatus = statusFilter.toLowerCase();
      if (t.status !== matchStatus) return false;
    }

    // 3. Search query filter (by method, reference ID, or amount)
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      const methodStr = (t.method || "").toLowerCase();
      const typeStr = t.type.toLowerCase();
      const refStr = (t.reference_id || "").toLowerCase();
      const amountStr = String(t.amount);
      const isMatch = methodStr.includes(q) || typeStr.includes(q) || refStr.includes(q) || amountStr.includes(q);
      if (!isMatch) return false;
    }

    return true;
  });

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredTx.length / PAGE_SIZE));
  const paginatedTx = filteredTx.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <TopBar />
      <main className="space-y-4 px-4 pb-8 overflow-y-auto max-h-[85vh]">
        <h1 className="text-xl font-extrabold">Activity</h1>

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Total Won" value={`₹${totalWon.toLocaleString("en-IN")}`} tint="text-[color:var(--primary)]" />
          <Stat label="Total Bet" value={`₹${totalBets.toLocaleString("en-IN")}`} tint="text-foreground" />
          <Stat label="Win Rate" value={`${winRate}%`} tint="text-[color:var(--gold)]" />
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${t === tab ? "gradient-primary text-primary-foreground" : "glass text-muted-foreground"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Search & Status Filters */}
        <div className="flex gap-2 items-center">
          <div className="glass flex-1 flex items-center gap-2 rounded-2xl px-3 py-2 border border-white/5 shadow-inner">
            <Search size={14} className="text-muted-foreground" />
            <input 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground text-white" 
              placeholder="Search ID, method, type..." 
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="text-muted-foreground hover:text-white transition">
                <X size={12} />
              </button>
            )}
          </div>
          
          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="glass rounded-2xl px-3 py-2 text-xs font-bold bg-neutral-950 border border-white/5 text-white focus:outline-none focus:border-rose-500/50 cursor-pointer"
          >
            <option value="All" className="bg-neutral-950">All Status</option>
            <option value="Success" className="bg-neutral-950">Success</option>
            <option value="Pending" className="bg-neutral-950">Pending</option>
            <option value="Failed" className="bg-neutral-950">Failed</option>
          </select>
        </div>

        <div className="space-y-2">
          {paginatedTx.length > 0 ? (
            paginatedTx.map((tx) => {
              let icon = Trophy;
              let tint = "gradient-primary";
              let title = "";
              let sub = "";
              let amount = "";
              let positive = false;

              const formattedDate = new Date(tx.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

              if (tx.type === 'deposit') {
                icon = ArrowDownToLine;
                tint = "gradient-gold";
                title = `Deposit · ${tx.method?.toUpperCase() || 'Manual'}`;
                sub = `UTR: ${tx.reference_id || 'Pending'} · ${formattedDate}`;
                amount = `+₹${Number(tx.amount).toLocaleString()}`;
                positive = true;
              } else if (tx.type === 'withdraw') {
                icon = ArrowUpFromLine;
                tint = "gradient-danger";
                title = `Withdraw · ${tx.method?.toUpperCase() || 'Manual'}`;
                sub = `${formattedDate}`;
                amount = `-₹${Number(tx.amount).toLocaleString()}`;
                positive = false;
              } else if (tx.type === 'bet') {
                icon = XCircle;
                tint = "bg-white/10";
                title = `${tx.method} · Bet placed`;
                sub = `${formattedDate}`;
                amount = `-₹${Number(tx.amount).toLocaleString()}`;
                positive = false;
              } else if (tx.type === 'win') {
                icon = Trophy;
                tint = tx.method === 'Aviator' ? "gradient-primary" : tx.method === 'Color' ? "gradient-neon" : "gradient-gold";
                title = `${tx.method} · Won payout`;
                sub = `${formattedDate}`;
                amount = `+₹${Number(tx.amount).toLocaleString()}`;
                positive = true;
              } else if (tx.type === 'bonus') {
                icon = Gift;
                tint = "gradient-neon";
                title = `Welcome Bonus`;
                sub = `${formattedDate}`;
                amount = `+₹${Number(tx.amount).toLocaleString()}`;
                positive = true;
              } else if (tx.type === 'referral') {
                icon = Users;
                tint = "gradient-primary";
                title = `Referral Reward`;
                sub = `Referral payout · ${formattedDate}`;
                amount = `+₹${Number(tx.amount).toLocaleString()}`;
                positive = true;
              }

              return (
                <Row 
                  key={tx.id} 
                  Icon={icon} 
                  title={title} 
                  sub={sub} 
                  amount={amount} 
                  positive={positive} 
                  tint={tint} 
                  isAuto={tx.details?.is_auto || false}
                  note={tx.status === 'pending' ? 'Pending' : tx.status === 'failed' ? 'Failed' : undefined} 
                />
              );
            })
          ) : (
            <div className="glass text-center p-6 rounded-2xl text-xs text-muted-foreground">
              No transactions logged for this category.
            </div>
          )}
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="glass-strong flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <ChevronLeft size={14} /> Prev
            </button>
            
            <span className="text-xs font-semibold text-muted-foreground select-none">
              Page <span className="text-white font-bold">{currentPage}</span> of <span className="text-white font-bold">{totalPages}</span>
            </span>
            
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="glass-strong flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </main>
    </>
  );
}

function Stat({ label, value, tint }: { label: string; value: string; tint: string }) {
  return (
    <div className="glass rounded-2xl p-3 text-center">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={`mt-1 text-sm font-extrabold ${tint}`}>{value}</p>
    </div>
  );
}

function Row({ Icon, title, sub, amount, positive, tint, isAuto, note }: {
  Icon: React.ComponentType<{ size?: number }>; title: string; sub: string; amount: string; positive?: boolean; tint: string; isAuto?: boolean; note?: string;
}) {
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-3">
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tint} text-white`}>
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-bold">{title}</p>
          {isAuto && (
            <span className="text-[8px] bg-rose-500/10 border border-rose-500/30 text-rose-400 font-extrabold px-1 rounded-sm select-none">
              AUTO
            </span>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-extrabold ${positive ? "text-[color:var(--primary)]" : "text-foreground"}`}>{amount}</p>
        {note && <p className={`text-[10px] ${note === 'Pending' ? 'text-[color:var(--warning)]' : 'text-red-400'}`}>{note}</p>}
      </div>
    </div>
  );
}
