import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Rocket, ShieldCheck, Zap, Gamepad2, Coins, Trophy, ArrowRight, CheckCircle2, ChevronDown, MessageSquare } from "lucide-react";
import { api, STORAGE_BASE } from "../lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NeonPlay — Play Aviator & Win Cash" },
      { name: "description", content: "Premium gaming arena. Play Aviator, Color Prediction & Chicken Road. Instant UPI payouts." },
    ],
  }),
  component: FullLandingPage,
});

function FullLandingPage() {
  const nav = useNavigate();
  const [welcomeBonus, setWelcomeBonus] = useState(200);
  const [settings, setSettings] = useState<any>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  useEffect(() => {
    // 1. If already logged in, skip landing and go straight to game lobby
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (token) {
      nav({ to: "/home" });
    }

    // 2. Fetch dynamic welcome bonus setting from backend settings API
    api.getSettings()
      .then((settings: any) => {
        setSettings(settings);
        if (settings && settings.welcome_bonus) {
          setWelcomeBonus(settings.welcome_bonus);
        }
      })
      .catch(() => {});
  }, [nav]);

  const siteName = settings?.site_name || "NeonPlay";
  const siteLogo = settings?.site_logo && settings.site_logo !== "N" 
    ? (settings.site_logo.startsWith("http") ? settings.site_logo : `${STORAGE_BASE}${settings.site_logo}`) 
    : null;

  const faqs = [
    {
      q: "How do I claim my welcome bonus?",
      a: `Simply sign up for a new account. Your ₹${welcomeBonus} Welcome Bonus will be credited to your wallet balance instantly.`
    },
    {
      q: "How and when can I request withdrawals?",
      a: "Withdrawals are processed securely every week on Fridays. You can withdraw directly to your UPI ID or Bank account."
    },
    {
      q: "Is the platform secure and fair?",
      a: "Yes. All games use standard random generator logic verified for fair play. Transaction proofs are audited manually for absolute safety."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-rose-500 selection:text-white relative overflow-x-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-rose-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />

      {/* Top Brand Navbar (ONLY Logo & Login) */}
      <nav className="border-b border-white/5 backdrop-blur-md sticky top-0 z-50 bg-slate-950/75">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {siteLogo ? (
              <img src={siteLogo} alt="Logo" className="h-10 w-10 object-contain rounded-xl shadow-[0_0_20px_rgba(255,42,95,0.3)]" />
            ) : (
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-r from-rose-500 to-violet-600 shadow-[0_0_20px_rgba(255,42,95,0.3)]">
                <Rocket size={20} className="text-white" />
              </div>
            )}
            <span className="text-2xl font-black tracking-tight text-white bg-clip-text">{siteName}</span>
          </div>

          <Link 
            to="/login" 
            className="rounded-2xl bg-white/5 border border-white/10 px-6 py-2.5 text-sm font-bold text-white hover:bg-white/10 hover:border-white/20 transition-all shadow-md"
          >
            Login to Account
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="max-w-7xl mx-auto px-6 pt-16 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative">
        {/* Left Info Column */}
        <div className="flex flex-col items-start text-left">
          <div className="flex flex-col gap-2 mb-6 animate-geco-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-xs font-black text-rose-400 tracking-wide uppercase w-fit">
              ⚡ GET ₹{welcomeBonus} SIGNUP BONUS INSTANTLY
            </div>
            {/* Special glowing Daily Free Spin banner */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px] sm:text-xs font-extrabold text-amber-400 tracking-wide w-fit animate-pulse-glow shadow-inner">
              🎁 DAILY FREE SPIN: Spin the wheel every day & win free withdrawable cash! No deposit required.
            </div>
          </div>

          <h1 className="text-5xl md:text-6xl font-black leading-[1.1] tracking-tight mb-6 animate-geco-up">
            The Ultimate <br />
            <span className="bg-gradient-to-r from-rose-500 via-pink-500 to-violet-500 bg-clip-text text-transparent">Gaming Arena</span>
          </h1>

          <p className="text-slate-400 text-lg mb-8 max-w-lg leading-relaxed animate-geco-up">
            Experience high-stakes flight multipliers, predict fast colors, open reward chest paths, and withdraw your cash instantly to your bank account.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto animate-geco-up">
            <Link
              to="/register"
              style={{ clipPath: "polygon(12px 0%, 100% 0%, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0% 100%, 0% 12px)" }}
              className="bg-gradient-to-r from-rose-500 to-violet-600 flex items-center justify-center gap-3 px-10 py-5 text-base font-black text-white hover:opacity-95 shadow-[0_0_35px_rgba(255,42,95,0.4)] transition transform hover:scale-[1.03] select-none uppercase tracking-wider"
            >
              PLAY NOW (CREATE ACCOUNT)
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>

        {/* Right Columns: Dual Overlapping Blended Graphics (Geco Style) */}
        <div className="relative w-full max-w-lg h-[400px] select-none flex items-center justify-center lg:mt-0 mt-12 overflow-visible">
          {/* Glowing tech grid lines behind the image */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
          
          {/* Ambient Rotating Cyber Radar Circle (Geco Style) */}
          <div className="absolute inset-[-25%] sm:inset-[-35%] flex items-center justify-center pointer-events-none -z-10 animate-spin-slow opacity-60 mix-blend-screen select-none">
            <img 
              src="/slider_circle.png" 
              alt="Rotating Radar Compass" 
              className="w-full h-full object-contain pointer-events-none filter drop-shadow-[0_0_25px_rgba(244,63,94,0.2)]"
            />
          </div>

          {/* Large pulsing background blur */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[350px] w-[350px] rounded-full bg-rose-500/10 blur-[64px] pointer-events-none animate-pulse-glow" />

          {/* Left Graphic: Chicken Road (glides from left on reload) */}
          <div className="absolute left-[2%] z-10 w-[55%] aspect-square animate-slide-in-left hover:scale-[1.03] transition duration-500">
            <img 
              src="/chicken_card.png" 
              alt="Chicken Arena" 
              style={{
                maskImage: "radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 80%)",
                WebkitMaskImage: "radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 80%)"
              }}
              className="w-full h-full object-cover pointer-events-none"
            />
          </div>

          {/* Right Graphic: Aviator 3D phone (glides from right on reload) */}
          <div className="absolute right-[2%] z-20 w-[60%] aspect-square animate-slide-in-right hover:scale-[1.03] transition duration-500">
            <img 
              src="/landing_hero.jpg" 
              alt="Aviator Arena" 
              style={{
                maskImage: "radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 80%)",
                WebkitMaskImage: "radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 80%)"
              }}
              className="w-full h-full object-cover pointer-events-none animate-[bounce_6s_infinite]"
            />
          </div>

          {/* Floating HUD Badges like the user's reference image */}
          {/* Green Verified shield check badge */}
          <div className="absolute top-[10%] right-[-10px] bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 p-3 rounded-full backdrop-blur-md shadow-[0_0_24px_rgba(16,185,129,0.25)] animate-pulse select-none z-30">
            <ShieldCheck size={24} />
          </div>

          {/* Golden Trophy badge */}
          <div className="absolute bottom-[10%] left-[-15px] bg-amber-500/15 border border-amber-500/35 text-amber-400 p-3 rounded-2xl backdrop-blur-md shadow-[0_0_24px_rgba(245,158,11,0.25)] select-none z-30">
            <Trophy size={22} className="animate-bounce" />
          </div>

          {/* High speed performance badge */}
          <div className="absolute top-[45%] left-[-25px] bg-slate-950/80 border border-white/10 rounded-full px-3.5 py-1.5 flex items-center gap-1.5 shadow-lg select-none z-30">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
            <span className="text-[10px] font-black uppercase text-white/95">Instant Payouts active</span>
          </div>
        </div>
      </header>

      {/* Stats Counter Row Section */}
      <section className="max-w-7xl mx-auto px-6 py-12 border-y border-white/5 bg-slate-900/20 backdrop-blur-sm">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          <div>
            <h3 className="text-3xl md:text-4xl font-black text-white tracking-tight">52K+</h3>
            <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Total Users</p>
          </div>
          <div>
            <h3 className="text-3xl md:text-4xl font-black text-rose-500 tracking-tight">₹8.4Cr+</h3>
            <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Winnings Payout</p>
          </div>
          <div>
            <h3 className="text-3xl md:text-4xl font-black text-white tracking-tight">&lt; 3 Min</h3>
            <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Deposit Speed</p>
          </div>
          <div>
            <h3 className="text-3xl md:text-4xl font-black text-violet-500 tracking-tight">256-bit</h3>
            <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">SSL Security</p>
          </div>
        </div>
      </section>

      {/* Daily Free Spin Special Showcase Section */}
      <section className="max-w-7xl mx-auto px-6 py-12 relative">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        <div className="relative overflow-hidden rounded-[40px] border border-amber-500/20 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/20 p-8 md:p-12 shadow-[0_0_50px_rgba(245,158,11,0.05)]">
          {/* Background decorative elements */}
          <div className="absolute right-0 top-0 -mr-16 -mt-16 h-72 w-72 rounded-full bg-amber-500/10 blur-[80px] pointer-events-none" />
          <div className="absolute left-10 bottom-0 -ml-16 -mb-16 h-72 w-72 rounded-full bg-rose-500/5 blur-[80px] pointer-events-none" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Description Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/25 text-xs font-black text-amber-400 uppercase tracking-widest animate-pulse">
                🎁 100% Free Daily Draw
              </div>
              <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
                Spin the Daily Wheel <br />
                <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 bg-clip-text text-transparent">Win Up To ₹1,000 Free Cash</span>
              </h2>
              <p className="text-slate-400 text-base leading-relaxed max-w-xl">
                Every user gets one completely free spin every 24 hours. There are no deposit requirements, no hidden catches, and no tricks. Any rewards you land on are credited directly to your withdrawable winnings wallet!
              </p>
              
              {/* Highlight bullet points */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="flex items-center gap-3 bg-white/5 border border-white/5 rounded-2xl p-4">
                  <span className="text-2xl">💰</span>
                  <div>
                    <h4 className="text-sm font-bold text-white">Zero Deposit Required</h4>
                    <p className="text-[11px] text-slate-400">Play entirely for free daily</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-white/5 border border-white/5 rounded-2xl p-4">
                  <span className="text-2xl">⚡</span>
                  <div>
                    <h4 className="text-sm font-bold text-white">Instant Withdrawals</h4>
                    <p className="text-[11px] text-slate-400">Directly to UPI or Bank accounts</p>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Link to="/register" className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-8 py-4 text-sm font-black text-neutral-950 shadow-[0_0_30px_rgba(245,158,11,0.25)] hover:opacity-95 transform hover:scale-[1.02] transition">
                  CLAIM YOUR FREE SPIN NOW <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Right Graphic Column: Spinning wheel preview card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-sm aspect-square border border-white/10 rounded-[36px] bg-slate-950/60 p-4 shadow-2xl hover:border-amber-500/20 transition duration-500 group overflow-hidden">
                <img 
                  src="/wheel_card.png" 
                  alt="Daily Free Wheel Spin" 
                  className="w-full h-full object-cover rounded-[28px] group-hover:rotate-12 transition duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
                
                {/* Floating spin overlay tag */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-amber-500 text-neutral-950 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-wider shadow-lg animate-bounce cursor-pointer">
                  👉 SPIN & WIN 👈
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Games Grid Section */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-sm font-black uppercase tracking-widest text-rose-500 mb-2">Instant Play Lobby</h2>
          <h3 className="text-3xl md:text-4xl font-black text-white">Explore Our Premium Games</h3>
          <p className="text-slate-400 mt-3 text-sm max-w-md mx-auto">Click any game below to sign in and play with immediate stakes credit.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Aviator Card */}
          <div className="border border-white/5 rounded-3xl bg-slate-900/40 p-6 flex flex-col justify-between hover:border-rose-500/20 hover:translate-y-[-4px] transition-all">
            <div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/10 text-rose-400 mb-6">
                <Rocket size={24} className="rotate-45" />
              </div>
              <h4 className="text-lg font-black text-white mb-2">Aviator Crash</h4>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">The premier crash simulator game. Place a bet, watch the multiplier scale, and cash out before the plane flies away.</p>
            </div>
            <Link to="/login" className="flex items-center justify-between text-xs font-bold text-rose-400 border border-rose-500/10 bg-rose-500/5 rounded-xl px-4 py-3 hover:bg-rose-500/10 transition">
              Play Aviator <ArrowRight size={14} />
            </Link>
          </div>

          {/* Color Prediction Card */}
          <div className="border border-white/5 rounded-3xl bg-slate-900/40 p-6 flex flex-col justify-between hover:border-violet-500/20 hover:translate-y-[-4px] transition-all">
            <div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/10 text-violet-400 mb-6">
                <Gamepad2 size={24} />
              </div>
              <h4 className="text-lg font-black text-white mb-2">Color Prediction</h4>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">Test your intuition by predicting color sequences. Guess Green, Red, or Violet correctly to double or triple your rewards instantly.</p>
            </div>
            <Link to="/login" className="flex items-center justify-between text-xs font-bold text-violet-400 border border-violet-500/10 bg-violet-500/5 rounded-xl px-4 py-3 hover:bg-violet-500/10 transition">
              Play Color Prediction <ArrowRight size={14} />
            </Link>
          </div>

          {/* Chicken Road Card */}
          <div className="border border-white/5 rounded-3xl bg-slate-900/40 p-6 flex flex-col justify-between hover:border-amber-500/20 hover:translate-y-[-4px] transition-all">
            <div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-500/10 text-amber-400 mb-6">
                <Trophy size={24} />
              </div>
              <h4 className="text-lg font-black text-white mb-2">Chicken Road</h4>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">Dodge the hidden traps in this path exploration game. Choose grass spots, cash out multipliers dynamically at any road step.</p>
            </div>
            <Link to="/login" className="flex items-center justify-between text-xs font-bold text-amber-400 border border-amber-500/10 bg-amber-500/5 rounded-xl px-4 py-3 hover:bg-amber-500/10 transition">
              Play Chicken Road <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Platform Features Highlight (Why Choose Us) Section */}
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="border border-white/5 rounded-[2.50rem] bg-gradient-to-br from-slate-900/80 to-slate-950 p-8 md:p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-violet-500/5 rounded-full blur-[80px]" />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-violet-400 mb-2">Platform Infrastructure</h2>
              <h3 className="text-3xl font-black text-white leading-tight">Advanced Features For Pro Players</h3>
              <p className="text-slate-400 text-sm mt-3 leading-relaxed">We provide premium system services built on top of high performance standards to ensure absolute trust.</p>
              
              <ul className="mt-8 flex flex-col gap-4">
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-sm font-black text-white">Guaranteed Payout Days</h5>
                    <p className="text-xs text-slate-400 mt-0.5">Withdrawals are processed weekly on Fridays. Clear limits and fast ledger reporting.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-sm font-black text-white">Manual Proof Verification</h5>
                    <p className="text-xs text-slate-400 mt-0.5">Every deposit UTR and transaction screenshot is manually verified by admin for 100% security.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-sm font-black text-white">Interactive Daily Reward</h5>
                    <p className="text-xs text-slate-400 mt-0.5">Spin the lucky wheel once daily to claim immediate cash credits for active play.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-white/5 rounded-2xl bg-slate-950 p-6 flex flex-col items-start">
                <Zap size={22} className="text-rose-500 mb-4" />
                <h4 className="text-sm font-black text-white">Instant UPI Settlement</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-2">Payouts are settled directly via standard UPI. Simple bank reference audit logs.</p>
              </div>

              <div className="border border-white/5 rounded-2xl bg-slate-950 p-6 flex flex-col items-start">
                <MessageSquare size={22} className="text-violet-400 mb-4" />
                <h4 className="text-sm font-black text-white">Real-Time Support</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-2">Active customer assistance to answer your wallet or verification queries.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions (F.A.Q.) Section */}
      <section className="max-w-4xl mx-auto px-6 py-24">
        <div className="text-center mb-12">
          <h2 className="text-sm font-black uppercase tracking-widest text-violet-400 mb-2">Have Questions?</h2>
          <h3 className="text-3xl font-black text-white">FAQ & Platform Guides</h3>
        </div>

        <div className="flex flex-col gap-4">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className="border border-white/5 rounded-2xl bg-slate-900/40 overflow-hidden transition-all duration-300"
            >
              <button 
                onClick={() => setActiveFaq(activeFaq === index ? null : index)}
                className="w-full flex items-center justify-between p-6 text-left hover:bg-white/5 transition"
              >
                <span className="font-bold text-sm md:text-base text-white">{faq.q}</span>
                <ChevronDown 
                  size={18} 
                  className={`text-slate-400 transition-transform duration-300 ${activeFaq === index ? "rotate-180 text-rose-500" : ""}`} 
                />
              </button>
              
              <div 
                className={`transition-all duration-300 ease-in-out ${
                  activeFaq === index ? "max-h-40 border-t border-white/5 p-6 bg-slate-950/20" : "max-h-0 opacity-0 overflow-hidden"
                }`}
              >
                <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{faq.a}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-slate-950 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="flex items-center gap-3">
            {siteLogo ? (
              <img src={siteLogo} alt="Logo" className="h-8 w-8 object-contain rounded-lg" />
            ) : (
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-r from-rose-500 to-violet-600">
                <Rocket size={16} className="text-white" />
              </div>
            )}
            <span className="text-lg font-black text-white">{siteName}</span>
          </div>

          <p className="text-xs text-slate-500 max-w-md md:text-right">
            🔞 18+ Responsible Gaming. Play with discretion. All rights reserved. <br />
            &copy; {new Date().getFullYear()} {siteName} Platform. Powered by secure node encryption.
          </p>
        </div>
      </footer>
    </div>
  );
}
