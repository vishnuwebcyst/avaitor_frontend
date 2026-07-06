import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { Clock3, AlertTriangle, ShieldCheck, User } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/kyc")({
  head: () => ({ meta: [{ title: "KYC Verification — NeonPlay" }] }),
  component: Kyc,
});

function Kyc() {
  const queryClient = useQueryClient();
  const nav = useNavigate();
  const [fullName, setFullName] = useState("");
  const [docType, setDocType] = useState<"aadhaar" | "pan" | "passport" | "driving_license">("aadhaar");
  const [docNumber, setDocNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch dynamic user kyc status
  const { data: user, isLoading } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser()
  });

  const kycStatus = user?.kyc_status ?? "unsubmitted";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !docNumber.trim()) {
      toast.error("Please fill in all the details.");
      return;
    }

    setSubmitting(true);
    try {
      await api.kyc.submit({
        document_type: docType,
        document_number: docNumber,
        full_name: fullName
      });
      queryClient.invalidateQueries({ queryKey: ["auth_user"] });
      toast.success("KYC submitted successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit KYC.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="app-shell flex flex-col justify-center items-center">
        <p className="text-sm text-muted-foreground">Loading KYC details...</p>
      </div>
    );
  }

  return (
    <div className="app-shell flex flex-col">
      <ScreenHeader title="KYC Verification" subtitle="Unlock full features" back="/profile" />
      <main className="space-y-5 px-4 pb-8">
        
        {kycStatus === "approved" && (
          <section className="glass flex flex-col items-center rounded-3xl p-8 text-center border-emerald-500/20">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-emerald-500/10 text-emerald-400">
              <ShieldCheck size={40}/>
            </div>
            <h2 className="mt-5 text-xl font-extrabold text-emerald-400">KYC Approved</h2>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">Your account has been fully verified. Unlimited deposits and withdrawals are now unlocked.</p>
            <button onClick={() => nav({ to: "/profile" })} className="gradient-primary mt-6 w-full rounded-2xl py-3.5 text-sm font-bold text-primary-foreground">
              Back to Profile
            </button>
          </section>
        )}

        {kycStatus === "pending" && (
          <section className="glass flex flex-col items-center rounded-3xl p-8 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-full gradient-gold text-neutral-900 animate-pulse-glow">
              <Clock3 size={40}/>
            </div>
            <h2 className="mt-5 text-xl font-extrabold">Verification in Review</h2>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">Your documents are being verified by our admin. This usually takes 2–24 hours.</p>
            <div className="mt-5 grid w-full grid-cols-3 gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-emerald-500/15 py-2 text-emerald-300">Submitted</span>
              <span className="rounded-full gradient-gold py-2 text-neutral-900">In Review</span>
              <span className="rounded-full bg-white/5 py-2 text-muted-foreground">Approved</span>
            </div>
          </section>
        )}

        {(kycStatus === "unsubmitted" || kycStatus === "rejected") && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {kycStatus === "rejected" && (
              <div className="glass flex items-start gap-3 rounded-2xl p-4 border-red-500/20 bg-red-500/5">
                <AlertTriangle className="text-red-400 shrink-0" size={20} />
                <div>
                  <p className="text-xs font-bold text-red-400">KYC Verification Rejected</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Please check your details and re-submit. Check admin comments in profile.</p>
                </div>
              </div>
            )}

            <section className="glass space-y-4 rounded-3xl p-5">
              <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                <User size={18} className="text-[color:var(--neon)]" />
                <h2 className="text-sm font-bold">Personal & Document Details</h2>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Full Name (As on ID)</p>
                <input 
                  type="text"
                  placeholder="Arjun Mehta" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-2xl bg-black/25 px-4 py-3.5 text-sm outline-none border border-white/5 focus:border-[color:var(--primary)]" 
                  required
                />
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Document Type</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: "aadhaar", label: "Aadhaar Card" },
                    { key: "pan", label: "PAN Card" },
                    { key: "passport", label: "Passport" },
                    { key: "driving_license", label: "Driving Licence" }
                  ].map((doc) => (
                    <button 
                      key={doc.key} 
                      type="button"
                      onClick={() => setDocType(doc.key as any)}
                      className={`rounded-2xl py-3 text-xs font-bold transition ${docType === doc.key ? "gradient-neon text-white" : "bg-white/5 hover:bg-white/10"}`}
                    >
                      {doc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Document ID Number</p>
                <input 
                  type="text"
                  placeholder={`Enter ${docType.replace('_', ' ').toUpperCase()} number`} 
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="w-full rounded-2xl bg-black/25 px-4 py-3.5 text-sm outline-none border border-white/5 focus:border-[color:var(--primary)]" 
                  required
                />
              </div>
            </section>

            <button
              type="submit"
              disabled={submitting}
              className="gradient-primary w-full rounded-2xl py-4 text-sm font-bold text-primary-foreground glow-primary disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit KYC Documents"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
