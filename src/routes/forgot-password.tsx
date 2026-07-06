import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { Field } from "./login";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — NeonPlay" }] }),
  component: Forgot,
});

function Forgot() {
  const nav = useNavigate();
  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader title="Forgot password" back="/login" />
      <div className="flex flex-1 flex-col px-6 pt-6 pb-8">
        <p className="text-sm text-muted-foreground">Enter your email — we'll send a reset link.</p>
        <form onSubmit={(e) => { e.preventDefault(); nav({ to: "/otp" }); }} className="mt-6 space-y-4">
          <Field icon={<Mail size={16} />} label="Email" type="email" placeholder="you@example.com" />
          <button className="gradient-primary w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary">
            Send reset link
          </button>
        </form>
      </div>
    </div>
  );
}
