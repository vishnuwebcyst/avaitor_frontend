import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { FileText, ShieldCheck, HelpCircle } from "lucide-react";

export const Route = createFileRoute("/_app/terms")({
  head: () => ({ meta: [{ title: "Terms & Privacy — NeonPlay" }] }),
  component: TermsAndPrivacy,
});

function TermsAndPrivacy() {
  const [activeTab, setActiveTab] = useState<"terms" | "privacy">("terms");

  return (
    <>
      <ScreenHeader title="Terms & Privacy" subtitle="Legal guidelines & privacy policy" back="/profile" />
      <main className="space-y-4 px-4 pb-8 overflow-y-auto max-h-[80vh] flex-1 flex flex-col">
        {/* Tabs navigation */}
        <div className="flex bg-neutral-900 border border-white/5 rounded-2xl p-1 shrink-0">
          <button
            onClick={() => setActiveTab("terms")}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
              activeTab === "terms" 
                ? "bg-white/10 text-white font-black" 
                : "text-muted-foreground hover:text-white"
            }`}
          >
            Terms of Service
          </button>
          <button
            onClick={() => setActiveTab("privacy")}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
              activeTab === "privacy" 
                ? "bg-white/10 text-white font-black" 
                : "text-muted-foreground hover:text-white"
            }`}
          >
            Privacy Policy
          </button>
        </div>

        {/* Tab contents */}
        {activeTab === "terms" ? (
          <section className="glass rounded-3xl p-5 space-y-4 text-xs text-muted-foreground leading-relaxed flex-1 overflow-y-auto">
            <div className="flex items-center gap-2 text-white font-bold border-b border-white/5 pb-2.5">
              <FileText size={15} className="text-rose-400" />
              <span>Terms of Service</span>
            </div>

            <p className="text-[11px]">
              Welcome to NeonPlay. By registering or playing games on our platform, you agree to be bound by these Terms of Service. Please read them carefully.
            </p>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">1. Account Eligibility</h3>
              <p>
                You must be at least 18 years of age or the legal age of majority in your jurisdiction to open an account. You are solely responsible for ensuring that using our services is legal in your location.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">2. Deposit & Betting Rules</h3>
              <p>
                All deposits must be made using payment methods registered under your own name. Any suspicious deposits or credit card fraud will result in immediate account termination. Bets placed are final and cannot be cancelled or modified once confirmed.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">3. Anti-Fraud & Fair Play</h3>
              <p>
                Collusion, use of automated bots, or exploiting system errors is strictly prohibited. If we detect fraudulent activity, we reserve the right to freeze your balance and suspend your account pending investigation.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">4. Limitation of Liability</h3>
              <p>
                NeonPlay is provided 'as is' without warranties. We are not liable for network latency, server downtime, or system errors that cause loss of virtual stakes or gaming history.
              </p>
            </div>
            
            <p className="text-[10px] text-center text-muted-foreground/50 border-t border-white/5 pt-4">
              Last Updated: July 2026
            </p>
          </section>
        ) : (
          <section className="glass rounded-3xl p-5 space-y-4 text-xs text-muted-foreground leading-relaxed flex-1 overflow-y-auto">
            <div className="flex items-center gap-2 text-white font-bold border-b border-white/5 pb-2.5">
              <ShieldCheck size={15} className="text-emerald-400" />
              <span>Privacy Policy</span>
            </div>

            <p className="text-[11px]">
              At NeonPlay, we protect your personal information. This Privacy Policy details how we collect, store, and process your data.
            </p>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">1. Information We Collect</h3>
              <p>
                We collect information provided during registration (Name, Phone number, Email address) and device statistics (IP address, operating system, network provider) to prevent multi-accounting and unauthorized login.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">2. Document Storage & KYC</h3>
              <p>
                Any KYC details submitted (Aadhaar, PAN) are stored securely under encrypted storage layers. This information is only processed for regulatory compliance and identity verification during withdrawals.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">3. Data Sharing Policies</h3>
              <p>
                We do not sell, rent, or trade your personal information with third parties. Data is shared only with processing gateways (e.g., payment vendors) to execute deposits and automated withdrawals.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-white font-semibold">4. Security Measures</h3>
              <p>
                We implement industry-grade SSL encryption and secure databases to protect your personal details against unauthorized access, loss, or disclosure.
              </p>
            </div>
            
            <p className="text-[10px] text-center text-muted-foreground/50 border-t border-white/5 pt-4">
              Last Updated: July 2026
            </p>
          </section>
        )}
      </main>
    </>
  );
}
