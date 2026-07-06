import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { KeyRound, ShieldAlert, Eye, EyeOff } from "lucide-react";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/security")({
  head: () => ({ meta: [{ title: "Security & Password — NeonPlay" }] }),
  component: Security,
});

function Security() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api.auth.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      toast.success("Password changed successfully!");
      navigate({ to: "/profile" });
    } catch (err: any) {
      toast.error(err.message || "Failed to change password. Please check your current password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <ScreenHeader title="Security & Password" subtitle="Change or update password" back="/profile" />
      <main className="space-y-5 px-4 pb-8 overflow-y-auto max-h-[80vh]">
        <section className="glass rounded-3xl p-5">
          <div className="flex items-center gap-3 border-b border-white/5 pb-4 mb-4">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-rose-400">
              <KeyRound size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Change Password</h2>
              <p className="text-[10px] text-muted-foreground">Keep your account secure with a strong password</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold block mb-1.5">
                Current Password
              </label>
              <div className="relative flex items-center">
                <input
                  type={showCurrent ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-xl bg-neutral-900 border border-white/5 pl-3 pr-10 py-2.5 text-xs font-semibold text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 text-muted-foreground hover:text-white focus:outline-none"
                >
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold block mb-1.5">
                New Password
              </label>
              <div className="relative flex items-center">
                <input
                  type={showNew ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="•••••••• (Min. 6 characters)"
                  className="block w-full rounded-xl bg-neutral-900 border border-white/5 pl-3 pr-10 py-2.5 text-xs font-semibold text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 text-muted-foreground hover:text-white focus:outline-none"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold block mb-1.5">
                Confirm New Password
              </label>
              <div className="relative flex items-center">
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-xl bg-neutral-900 border border-white/5 pl-3 pr-10 py-2.5 text-xs font-semibold text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 text-muted-foreground hover:text-white focus:outline-none"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="gradient-primary w-full rounded-2xl py-3.5 text-sm font-bold text-primary-foreground glow-primary flex items-center justify-center gap-1.5 disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all mt-6"
            >
              {submitting ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        </section>

        <section className="glass rounded-2xl p-4 flex gap-3 items-start border border-yellow-500/10">
          <ShieldAlert size={18} className="text-yellow-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs font-bold text-white">Security Tip</h3>
            <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
              Ensure your new password uses a combination of letters, numbers, and special characters. Avoid reusing old passwords or simple patterns.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
