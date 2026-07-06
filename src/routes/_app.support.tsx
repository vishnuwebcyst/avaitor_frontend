import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { Headphones, Send, Bot, User, Check, SendHorizonal, Plus, Minus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/support")({
  head: () => ({ meta: [{ title: "Support Center — NeonPlay" }] }),
  component: Support,
});

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  time: string;
}

const FAQ_ITEMS = [
  {
    q: "How can I deposit money?",
    a: "Go to the Wallet tab, select 'Deposit', choose/enter an amount, and complete the payment using your favorite UPI app. Your balance will update instantly."
  },
  {
    q: "What are the withdrawal limits and timing?",
    a: "The minimum withdrawal is ₹100. Withdrawals are processed instantly via automated UPI payout channels. However, depending on banking networks, it may occasionally take up to 15-30 minutes."
  },
  {
    q: "Are the games fair?",
    a: "Absolutely! NeonPlay games use provably fair mathematical models (e.g., multiplier algorithms based on secure server seeds). No results can be predicted or altered."
  },
  {
    q: "How does the referral bonus work?",
    a: "Share your unique referral code found in your Profile. When your friends register and make their first deposit, both of you receive a cash bonus credited directly to your promo/winnings wallet."
  }
];

function FAQAccordion({ q, a }: { q: string; a: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-white/5 last:border-b-0 py-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between text-left focus:outline-none"
      >
        <span className="text-xs font-bold text-white pr-4">{q}</span>
        {isOpen ? <Minus size={14} className="text-rose-400 shrink-0" /> : <Plus size={14} className="text-muted-foreground shrink-0" />}
      </button>
      {isOpen && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground animate-fade-in">
          {a}
        </p>
      )}
    </div>
  );
}

function Support() {
  const [mode, setMode] = useState<"menu" | "chat">("menu");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      sender: "bot",
      text: "Hello! Welcome to NeonPlay Support. I'm NeonBot, your assistant. How can I help you today?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsgText = chatInput.trim();
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: userMsgText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsTyping(true);

    // Simulate Bot Response
    setTimeout(() => {
      let botText = "I'm sorry, I didn't quite catch that. Could you please specify if you're asking about 'deposit', 'withdrawal', or 'games'?";
      
      const lower = userMsgText.toLowerCase();
      if (lower.includes("deposit") || lower.includes("pay") || lower.includes("recharge")) {
        botText = "To deposit: Go to Wallet -> Deposit -> Enter amount -> Pay with UPI. Let me know if you face an issue with a transaction ID!";
      } else if (lower.includes("withdraw") || lower.includes("payout") || lower.includes("cashout")) {
        botText = "Withdrawals require KYC verification to be approved. Once approved, you can withdraw a minimum of ₹100 instantly via UPI.";
      } else if (lower.includes("game") || lower.includes("chicken") || lower.includes("aviator")) {
        botText = "We offer premium crash games like Aviator, Chicken Road, and Wheel Spin. All games are audited and 100% fair!";
      } else if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey")) {
        botText = "Hello there! How can I help you with your NeonPlay account today?";
      }

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: botText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <>
      <ScreenHeader
        title="Support Center"
        subtitle={mode === "chat" ? "Live Chat with NeonBot" : "How can we help?"}
        back={mode === "chat" ? undefined : "/profile"}
        right={
          mode === "chat" ? (
            <button
              onClick={() => setMode("menu")}
              className="rounded-xl bg-white/5 border border-white/10 px-3 py-1.5 text-[10px] font-bold text-rose-400 hover:bg-white/10"
            >
              Exit Chat
            </button>
          ) : null
        }
      />
      <main className="space-y-4 px-4 pb-8 flex-1 flex flex-col justify-between overflow-y-auto max-h-[80vh]">
        {mode === "menu" ? (
          <div className="space-y-4">
            {/* Top Info Banner */}
            <section className="glass rounded-3xl p-5 flex items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/10">
                <Headphones size={22} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white">24/7 Support Available</h2>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-normal">
                  Our system is fully automated. Start a live chat or find quick solutions to common queries below.
                </p>
              </div>
            </section>

            {/* Quick Actions */}
            <section className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMode("chat")}
                className="glass rounded-2xl p-4 text-center hover:bg-white/10 transition-all border border-white/5 hover:border-rose-500/20 active:scale-95"
              >
                <div className="mx-auto grid h-8 w-8 place-items-center rounded-xl bg-rose-500/10 text-rose-400 mb-2">
                  <Bot size={16} />
                </div>
                <span className="text-xs font-bold text-white block">Start Live Chat</span>
                <span className="text-[9px] text-muted-foreground mt-0.5 block">Talk to our assistant</span>
              </button>

              <a
                href="https://t.me/neonplay_support_mock"
                target="_blank"
                rel="noreferrer"
                className="glass rounded-2xl p-4 text-center hover:bg-white/10 transition-all border border-white/5 active:scale-95 block"
              >
                <div className="mx-auto grid h-8 w-8 place-items-center rounded-xl bg-sky-500/10 text-sky-400 mb-2">
                  <Send size={15} className="rotate-45 -translate-x-0.5 translate-y-0.5" />
                </div>
                <span className="text-xs font-bold text-white block">Telegram Channel</span>
                <span className="text-[9px] text-muted-foreground mt-0.5 block">Official announcements</span>
              </a>
            </section>

            {/* FAQs */}
            <section className="glass rounded-3xl p-5">
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-black mb-2 border-b border-white/5 pb-2">
                Frequently Asked Questions
              </h3>
              <div className="divide-y divide-white/5">
                {FAQ_ITEMS.map((item, idx) => (
                  <FAQAccordion key={idx} q={item.q} a={item.a} />
                ))}
              </div>
            </section>

            <section className="glass rounded-2xl p-4 text-center border border-white/5">
              <p className="text-[10px] text-muted-foreground">
                Still have questions? Email us directly at <span className="text-rose-400 font-bold">support@neonplay.com</span>
              </p>
            </section>
          </div>
        ) : (
          /* Live Chat Window */
          <div className="flex flex-col h-[70vh] glass rounded-3xl overflow-hidden border border-white/5">
            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 max-h-[58vh]">
              {messages.map((m) => {
                const isBot = m.sender === "bot";
                return (
                  <div key={m.id} className={`flex gap-2 max-w-[85%] ${isBot ? "" : "ml-auto flex-row-reverse"}`}>
                    <div className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${isBot ? "bg-rose-500/10 text-rose-400" : "bg-neutral-800 text-white"}`}>
                      {isBot ? <Bot size={14} /> : <User size={14} />}
                    </div>
                    <div>
                      <div className={`rounded-2xl px-3 py-2 text-xs leading-relaxed font-semibold ${
                        isBot 
                          ? "bg-neutral-900 border border-white/5 text-white rounded-tl-none" 
                          : "gradient-primary text-primary-foreground rounded-tr-none"
                      }`}>
                        {m.text}
                      </div>
                      <span className="text-[9px] text-muted-foreground mt-1 block px-1 text-right">{m.time}</span>
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex gap-2 max-w-[80%]">
                  <div className="grid h-7 w-7 place-items-center rounded-lg bg-rose-500/10 text-rose-400">
                    <Bot size={14} />
                  </div>
                  <div className="bg-neutral-900 border border-white/5 text-muted-foreground rounded-2xl rounded-tl-none px-3 py-2 text-xs flex items-center gap-1">
                    <span className="animate-bounce">●</span>
                    <span className="animate-bounce delay-75">●</span>
                    <span className="animate-bounce delay-150">●</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Footer */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-white/5 bg-black/30 flex gap-2 items-center">
              <input
                type="text"
                value={chatInput}
                disabled={isTyping}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about deposits, cashouts, or games..."
                className="flex-1 bg-neutral-900 border border-white/5 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500/50"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isTyping}
                className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-primary-foreground glow-primary disabled:opacity-45 hover:brightness-110 active:scale-95 transition-all"
              >
                <SendHorizonal size={14} />
              </button>
            </form>
          </div>
        )}
      </main>
    </>
  );
}
