import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ScreenHeader } from "../components/app/ScreenHeader";
import { Star, MessageSquare, Award } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/rate")({
  head: () => ({ meta: [{ title: "Rate Us — NeonPlay" }] }),
  component: Rate,
});

function Rate() {
  const navigate = useNavigate();
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error("Please select a star rating first!");
      return;
    }

    setSubmitting(true);
    // Simulate API call to save feedback
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      toast.success("Thank you for your rating!");
      
      // Play a success tick or redirect back after 2 seconds
      setTimeout(() => {
        navigate({ to: "/profile" });
      }, 2000);
    }, 1200);
  };

  return (
    <>
      <ScreenHeader title="Rate NeonPlay" subtitle="We value your feedback" back="/profile" />
      <main className="space-y-5 px-4 pb-8 overflow-y-auto max-h-[80vh]">
        {submitted ? (
          <section className="glass rounded-3xl p-8 text-center flex flex-col items-center justify-center min-h-[50vh] space-y-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 animate-bounce">
              <Award size={32} />
            </div>
            <h2 className="text-lg font-black text-white">Thank You!</h2>
            <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
              Your review helps us make NeonPlay even better. We've recorded your {rating}-star rating.
            </p>
            <p className="text-[10px] text-emerald-500 font-bold pt-4 animate-pulse">Redirecting back...</p>
          </section>
        ) : (
          <section className="glass rounded-3xl p-5">
            <div className="flex flex-col items-center text-center space-y-2 mb-6">
              <h2 className="text-base font-extrabold text-white">How is your experience?</h2>
              <p className="text-xs text-muted-foreground max-w-xs">
                Your feedback helps us build the ultimate arena for premium instant gaming.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Star Rating selector */}
              <div className="flex justify-center items-center gap-2 py-4">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isActive = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 transition-transform active:scale-95 duration-200"
                    >
                      <Star
                        size={36}
                        className={`transition-all duration-300 ${
                          isActive 
                            ? "fill-yellow-400 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)] scale-110" 
                            : "text-neutral-700 hover:text-neutral-500"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {rating > 0 && (
                <p className="text-center text-xs font-bold text-yellow-400 animate-fade-in">
                  {rating === 5 && "Excellent! We love it. ⭐"}
                  {rating === 4 && "Great! Almost perfect. 👍"}
                  {rating === 3 && "Good! Let us know how to improve. 😊"}
                  {rating === 2 && "Fair. We'll work on it. 🛠️"}
                  {rating === 1 && "Poor. Let us make it up to you. 😔"}
                </p>
              )}

              {/* Feedback Area */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1.5 mb-2">
                  <MessageSquare size={12} />
                  Write a review (Optional)
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Share details about what you liked, or areas we can improve..."
                  rows={4}
                  className="block w-full rounded-xl bg-neutral-900 border border-white/5 p-3 text-xs font-semibold text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500/50 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="gradient-primary w-full rounded-2xl py-3.5 text-sm font-bold text-primary-foreground glow-primary flex items-center justify-center gap-1.5 disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all mt-6"
              >
                {submitting ? "Submitting feedback..." : "Submit Review"}
              </button>
            </form>
          </section>
        )}
      </main>
    </>
  );
}
