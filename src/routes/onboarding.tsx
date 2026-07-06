import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Gamepad2, ShieldCheck, Zap, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Welcome — NeonPlay" }] }),
  component: Onboarding,
});

const slides = [
  {
    Icon: Gamepad2,
    title: "Premium Games, One App",
    desc: "Aviator, Color Prediction, Chicken Road & more — all in one place.",
    tint: "gradient-primary",
  },
  {
    Icon: ShieldCheck,
    title: "Secure Wallet",
    desc: "Bank-grade encryption keeps your money safe with instant KYC.",
    tint: "gradient-neon",
  },
  {
    Icon: Zap,
    title: "Fast Payments",
    desc: "UPI & bank withdrawals settled in minutes, not days.",
    tint: "gradient-gold",
  },
] as const;

function Onboarding() {
  const [i, setI] = useState(0);
  const nav = useNavigate();
  const slide = slides[i];
  const last = i === slides.length - 1;

  return (
    <div className="app-shell flex flex-col pb-6">
      <div className="flex items-center justify-end px-5 pt-4">
        <Link to="/login" className="text-xs font-semibold text-muted-foreground">Skip</Link>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pt-4 text-center">
        <div className={`grid h-40 w-40 place-items-center rounded-[2.5rem] ${slide.tint} shadow-2xl`}>
          <slide.Icon size={72} className="text-white" strokeWidth={2} />
        </div>
        <h1 className="mt-10 text-2xl font-extrabold leading-tight">{slide.title}</h1>
        <p className="mt-3 max-w-xs text-sm text-muted-foreground">{slide.desc}</p>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2">
        {slides.map((_, idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-full transition-all ${idx === i ? "w-8 gradient-primary" : "w-2 bg-white/20"}`}
          />
        ))}
      </div>

      <div className="mt-8 px-6">
        <button
          onClick={() => (last ? nav({ to: "/login" }) : setI(i + 1))}
          className="gradient-primary flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary"
        >
          {last ? "Get Started" : "Continue"}
          <ChevronRight size={18} />
        </button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-foreground">Log in</Link>
        </p>
      </div>
    </div>
  );
}
