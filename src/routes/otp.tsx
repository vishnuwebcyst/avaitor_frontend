import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/otp")({
  head: () => ({ meta: [{ title: "Verify OTP — NeonPlay" }] }),
  component: Otp,
});

function Otp() {
  const nav = useNavigate();
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const pending = sessionStorage.getItem("pending_register");
    if (pending) {
      const data = JSON.parse(pending);
      setPhone(data.phone);
    } else {
      toast.error("No pending registration found. Redirecting...");
      nav({ to: "/register" });
    }
  }, []);

  const set = (i: number, v: string) => {
    if (!/^\d?$/.test(v)) return;
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!digits[i] && i > 0) {
        const next = [...digits];
        next[i - 1] = "";
        setDigits(next);
        refs.current[i - 1]?.focus();
        e.preventDefault();
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      refs.current[i - 1]?.focus();
      e.preventDefault();
    } else if (e.key === "ArrowRight" && i < 5) {
      refs.current[i + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (!/^\d+$/.test(pastedData)) return;

    const next = [...digits];
    for (let idx = 0; idx < Math.min(pastedData.length, 6); idx++) {
      next[idx] = pastedData[idx];
    }
    setDigits(next);

    const focusIndex = Math.min(pastedData.length, 5);
    refs.current[focusIndex]?.focus();
  };

  const handleVerify = async () => {
    const code = digits.join("");
    if (code.length < 4) {
      toast.error("Please enter a valid OTP code.");
      return;
    }

    setLoading(true);
    try {
      // 1. Verify OTP
      const verifyRes = await api.auth.verifyOtp(phone, code);
      if (!verifyRes.ok) {
        throw new Error("Invalid OTP code.");
      }

      // 2. Perform register
      const pending = sessionStorage.getItem("pending_register");
      if (!pending) {
        throw new Error("Registration details not found.");
      }

      const regData = JSON.parse(pending);
      await api.auth.register(regData);

      sessionStorage.removeItem("pending_register");
      toast.success("Account created successfully!");
      nav({ to: "/home" });
    } catch (err: any) {
      toast.error(err.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const pending = sessionStorage.getItem("pending_register");
      const emailVal = pending ? JSON.parse(pending).email : "";
      const res = await api.auth.sendOtp(phone, emailVal);
      toast.success(`New verification OTP sent to ${emailVal || "your email"}!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to resend OTP.");
    }
  };

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader title="Verify OTP" subtitle={`Sent to ${phone || "+91 ••••• •••••"}`} back="/register" />
      <div className="flex flex-1 flex-col px-6 pt-6 pb-8">
        <p className="text-sm text-muted-foreground">Enter the 6-digit code to continue.</p>

        <div className="mt-8 flex justify-between gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { refs.current[i] = el; }}
              value={d}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              maxLength={1}
              className="glass h-14 w-full rounded-2xl text-center text-lg font-bold text-foreground outline-none focus:ring-2 focus:ring-[color:var(--ring)]"
            />
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Didn't get code? <button onClick={handleResend} className="font-semibold text-[color:var(--neon)]">Resend Code</button>
        </p>

        <button
          onClick={handleVerify}
          disabled={loading}
          className="gradient-primary mt-auto w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify & continue"}
        </button>
      </div>
    </div>
  );
}
