import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Gift, Users, Plane, Palette, Egg, ChevronRight, Sparkles, RotateCw } from "lucide-react";
import { TopBar } from "../components/app/TopBar";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/home")({
  head: () => ({ meta: [{ title: "Home — NeonPlay" }] }),
  component: Home,
});

function Home() {
  // Fetch user info for live balance card
  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser()
  });

  // Fetch admin settings for active games and bonuses
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings()
  });

  // Fetch transactions for live recent activity log
  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => api.wallet.getTransactions()
  });

  const promoBalance = user?.balance ?? 0.00;
  const winningsBalance = user?.winnings_balance ?? 0.00;

  // Filter dynamic activity log (recent bets and wins)
  const activityRows = transactions
    ? transactions
        .filter(t => t.type === 'bet' || t.type === 'win')
        .slice(0, 4)
        .map(t => {
          const isWin = t.type === 'win';
          // Find corresponding bet a
<truncated 8103 bytes>
      <div className="absolute inset-0 -z-10 bg-black/45 backdrop-blur-[0.5px]" />
      )}

      <span className="w-fit rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">{tag}</span>
      {!bgImage && <Icon size={48} className="absolute right-3 bottom-3 text-white/40" />}
      <div>
        <p className="text-lg font-extrabold text-white">{title}</p>
        <p className="text-[11px] text-white/70">Play now →</p>
      </div>
    </Link>
  );
}

function OfferCard({ title, bonus, tint, Icon }: { title: string; bonus: string; tint: string; Icon: React.ComponentType<{ size?: number; className?: string }> }) {
  return (
    <div className={`relative overflow-hidden rounded-3xl ${tint} p-4 text-primary-foreground`}>
      <Icon size={24} className="opacity-90" />
      <p className="mt-3 text-[11px] font-semibold opacity-80">{title}</p>
      <p className="text-sm font-extrabold">{bonus}</p>
    </div>
  );
}

function ActivityRow({ game, bet, payout, at }: { game: string; bet: number; payout: number; at: string }) {
  const win = payout > 0;
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-3">
      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${win ? "gradient-primary" : "gradient-danger"} text-primary-foreground`}>
        {win ? "W" : "L"}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{game}</p>
        <p className="text-[11px] text-muted-foreground">Bet ₹{bet} · {at}</p>
      </div>
      <p className={`text-sm font-extrabold ${win ? "text-[color:var(--primary)]" : "text-[color:var(--destructive)]"}`}>
        {win ? `+₹${payout}` : `-₹${bet}`}
      </p>
    </div>
  );
}