import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ShieldCheck, KeyRound, Users, Headphones, LogOut, Edit3, Bell, FileText, Star, X, Check } from "lucide-react";
import { TopBar } from "../components/app/TopBar";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";
import { useState, useEffect } from "react";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({ meta: [{ title: "Profile — NeonPlay" }] }),
  component: Profile,
});

function Profile() {
  const queryClient = useQueryClient();
  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser()
  });

  // Edit Profile States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setEditName(user.name || "");
      setEditEmail(user.email || "");
      setEditPhone(user.phone || "");
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editEmail.trim() || !editPhone.trim()) {
      toast.error("All fields are required.");
      return;
    }
    setSaving(true);
    try {
      await api.auth.updateProfile({
        name: editName,
        email: editEmail,
        phone: editPhone,
      });
      setIsEditing(false);
      toast.success("Profile updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      toast.success("Logged out successfully.");
    } catch (e) {
      toast.error("Logout failed.");
    }
  };

  const name = user?.name ?? "Player";
  const email = user?.email ?? "player@example.com";
  const referralCode = user?.referral_code ?? "NEON4210";
  const kycStatus = user?.kyc_status ?? "unsubmitted";

  const avatar = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const getKycBadgeColor = () => {
    switch (kycStatus) {
      case "approved": return "bg-emerald-500/15 text-emerald-400";
      case "pending": return "bg-yellow-500/15 text-yellow-400";
      case "rejected": return "bg-red-500/15 text-red-400";
      default: return "bg-white/10 text-muted-foreground";
    }
  };

  return (
    <>
      <TopBar />
      <main className="space-y-5 px-4 pb-8 overflow-y-auto max-h-[85vh]">
        <section className="glass rounded-3xl p-5">
          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-rose-400">Edit Profile</span>
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setIsEditing(false)} 
                    className="glass-strong grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:text-white"
                  >
                    <X size={12}/>
                  </button>
                  <button 
                    type="submit" 
                    disabled={saving}
                    className="glass-strong grid h-7 w-7 place-items-center rounded-full text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                  >
                    <Check size={12}/>
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Name</label>
                  <input 
                    type="text" 
                    value={editName} 
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 block w-full rounded-xl bg-neutral-900 border border-white/5 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Email</label>
                  <input 
                    type="email" 
                    value={editEmail} 
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="mt-1 block w-full rounded-xl bg-neutral-900 border border-white/5 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Phone</label>
                  <input 
                    type="text" 
                    value={editPhone} 
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="mt-1 block w-full rounded-xl bg-neutral-900 border border-white/5 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-rose-500/50"
                  />
                </div>
              </div>
            </form>
          ) : (
            <div className="flex items-center gap-4">
              <div className="grid h-16 w-16 place-items-center rounded-2xl gradient-neon text-lg font-black text-white">
                {avatar}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold">{name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{email}</p>
                <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${getKycBadgeColor()}`}>
                  KYC {kycStatus.charAt(0).toUpperCase() + kycStatus.slice(1)}
                </span>
              </div>
              <button 
                onClick={() => setIsEditing(true)} 
                className="glass-strong grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"
              >
                <Edit3 size={14}/>
              </button>
            </div>
          )}

        </section>

        <section className="glass overflow-hidden rounded-2xl">
          <Row 
            to="/kyc" 
            Icon={ShieldCheck} 
            label="KYC Verification" 
            hint={kycStatus.charAt(0).toUpperCase() + kycStatus.slice(1)} 
            tint={kycStatus === 'approved' ? 'text-emerald-400' : kycStatus === 'pending' ? 'text-yellow-400' : 'text-muted-foreground'} 
          />
          <Row to="/security" Icon={KeyRound} label="Security & Password" />
          <Row to="/profile" Icon={Bell} label="Notifications" />
        </section>

        <section className="glass overflow-hidden rounded-2xl">
          <Row to="/profile" Icon={Users} label="Referral Program" hint={referralCode} />
          <Row to="/rate" Icon={Star} label="Rate NeonPlay" />
          <Row to="/support" Icon={Headphones} label="Support Center" />
          <Row to="/terms" Icon={FileText} label="Terms & Privacy" />
        </section>

        <button
          onClick={handleLogout}
          className="glass flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-[color:var(--destructive)]"
        >
          <LogOut size={16}/> Log out
        </button>

        <p className="pb-4 pt-2 text-center text-[10px] text-muted-foreground">NeonPlay v1.0.0 · Made with ⚡</p>
      </main>
    </>
  );
}



function Row({ to, Icon, label, hint, tint }: { to: string; Icon: React.ComponentType<{ size?: number }>; label: string; hint?: string; tint?: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 border-b border-white/5 p-4 last:border-b-0">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/5">
        <Icon size={16} />
      </div>
      <span className="flex-1 text-sm font-semibold">{label}</span>
      {hint && <span className={`text-[11px] font-bold ${tint ?? "text-muted-foreground"}`}>{hint}</span>}
      <ChevronRight size={16} className="text-muted-foreground" />
    </Link>
  );
}
