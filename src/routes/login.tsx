import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { api, STORAGE_BASE } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    return {
      token: (search.token as string) || undefined,
    };
  },
  head: () => ({ meta: [{ title: "Log in — NeonPlay" }] }),
  component: Login,
});

function Login() {
  const nav = useNavigate();
  const { token } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
  }, []);

  useEffect(() => {
    if (token) {
      setLoading(true);
      localStorage.setItem("auth_token", token);
      
      // Fetch user profile and save it to storage
      api.auth.getUser()
        .then((user) => {
          toast.success(`Logged in as ${user.name}`);
          nav({ to: "/home" });
        })
        .catch((err) => {
          toast.error(err.message || "Failed to log in via token");
          localStorage.removeItem("auth_token");
          localStorage.removeItem("auth_user");
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [token, nav]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.auth.login({ email, password });
      toast.success("Welcome back to NeonPlay!");
      nav({ to: "/home" });
    } catch (err: any) {
      toast.error(err.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell flex flex-col px-6 pt-10 pb-8">
      {settings?.site_logo && settings.site_logo !== "N" ? (
        <img src={settings.site_logo.startsWith("http") ? settings.site_logo : `${STORAGE_BASE}${settings.site_logo}`} alt="Logo" className="h-14 w-14 object-contain rounded-2xl shadow-lg" />
      ) : (
        <div className="grid h-14 w-14 place-items-center rounded-2xl gradient-primary text-primary-foreground font-black">
          {(settings?.site_name || "NeonPlay")[0].toUpperCase()}
        </div>
      )}
      <h1 className="mt-8 text-3xl font-extrabold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">Log in to keep the streak alive.</p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-4"
      >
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
          icon={<Lock size={16} />}
          label="Password"
          type={show ? "text" : "password"}
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          trailing={
            <button type="button" onClick={() => setShow((s) => !s)} className="text-muted-foreground">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-semibold text-[color:var(--neon)]">Forgot password?</Link>
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="gradient-primary mt-2 w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <div className="my-8 flex items-center gap-3 text-[11px] uppercase tracking-widest text-muted-foreground">
        <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button className="glass rounded-2xl py-3 text-xs font-semibold">Google</button>
        <button className="glass rounded-2xl py-3 text-xs font-semibold">Apple</button>
      </div>

      <p className="mt-auto pt-8 text-center text-xs text-muted-foreground">
        New here?{" "}
        <Link to="/register" className="font-semibold text-foreground">Create account</Link>
      </p>
    </div>
  );
}

export function Field({
  icon, label, trailing, ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ReactNode; label: string; trailing?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="glass flex items-center gap-3 rounded-2xl px-4 py-3.5">
        <span className="text-[color:var(--neon)]">{icon}</span>
        <input
          {...rest}
          className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        {trailing}
      </div>
    </label>
  );
}
