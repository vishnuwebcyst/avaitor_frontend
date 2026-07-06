import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Mail, Lock, User, Phone, Users, Eye, EyeOff } from "lucide-react";
import { Field } from "./login";
import { api, STORAGE_BASE } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Create account — NeonPlay" }] }),
  component: Register,
});

function Register() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [referral, setReferral] = useState("");
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Store in session storage for later registration after OTP
      sessionStorage.setItem(
        "pending_register",
        JSON.stringify({ name, email, phone, password, referred_by: referral })
      );

      const res = await api.auth.sendOtp(phone, email);
      toast.success(`Verification OTP sent to ${email}!`);
      nav({ to: "/otp" });
    } catch (err: any) {
      toast.error(err.message || "Failed to send OTP. Please check your phone number.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell flex flex-col px-6 pt-10 pb-8">
      {settings?.site_logo && settings.site_logo !== "N" ? (
        <img src={settings.site_logo.startsWith("http") ? settings.site_logo : `${STORAGE_BASE}${settings.site_logo}`} alt="Logo" className="h-14 w-14 object-contain rounded-2xl shadow-lg mb-6" />
      ) : (
        <div className="grid h-14 w-14 place-items-center rounded-2xl gradient-primary text-primary-foreground font-black mb-6">
          {(settings?.site_name || "NeonPlay")[0].toUpperCase()}
        </div>
      )}
      <h1 className="text-3xl font-extrabold">Create account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Join thousands of players today.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Field 
          icon={<User size={16} />} 
          label="Full Name" 
          placeholder="Arjun Mehta" 
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Field 
          icon={<Mail size={16} />} 
          label="Email" 
          type="email" 
          placeholder="you@example.com" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Field 
          icon={<Phone size={16} />} 
          label="Phone" 
          type="tel" 
          placeholder="+91 9876543210" 
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
        <Field 
          icon={<Lock size={16} />} 
          label="Password" 
          type={showPassword ? "text" : "password"} 
          placeholder="••••••••" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          trailing={
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-muted-foreground">
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />
        <Field 
          icon={<Users size={16} />} 
          label="Referral Code (Optional)" 
          placeholder="NEON4210" 
          value={referral}
          onChange={(e) => setReferral(e.target.value)}
        />

        <label className="flex items-start gap-2 text-[11px] text-muted-foreground">
          <input type="checkbox" defaultChecked required className="mt-0.5 accent-[color:var(--primary)]" />
          I agree to the Terms & Privacy Policy
        </label>

        <button 
          type="submit"
          disabled={loading}
          className="gradient-primary w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-50"
        >
          {loading ? "Sending OTP..." : "Create account"}
        </button>
      </form>

      <p className="mt-auto pt-8 text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-foreground">Log in</Link>
      </p>
    </div>
  );
}
