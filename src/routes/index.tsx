import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ArrowRight, Brain, MapPin, ShieldCheck, Sparkles, Users, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI CrowdSense — Turn community signals into action" },
      { name: "description", content: "Report local issues, let Gemini AI analyze them, and watch volunteers get dispatched in seconds. Built for hackathon-grade civic impact." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (user) navigate({ to: "/dashboard" }); }, [user, navigate]);

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0" style={{ background: "var(--gradient-glow)" }} />
      <section className="relative mx-auto max-w-7xl px-6 pt-20 pb-24 md:pt-32 md:pb-32 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary mb-6">
          <Sparkles className="h-3.5 w-3.5" /> Powered by Google Gemini
        </div>
        <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tighter">
          Your community,<br />
          <span className="text-gradient">heard by AI.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          AI CrowdSense turns scattered citizen reports into clear, prioritized actions —
          analyzed, classified, and routed to the right volunteer in seconds.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link to="/auth">
            <Button size="lg" className="bg-gradient-to-r from-primary to-accent text-primary-foreground glow group">
              Launch the platform
              <ArrowRight className="ml-2 h-4 w-4 transition group-hover:translate-x-1" />
            </Button>
          </Link>
          <Link to="/auth"><Button size="lg" variant="outline">Sign in</Button></Link>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-6 pb-24 grid gap-5 md:grid-cols-3">
        {[
          { icon: Brain, title: "Gemini Analysis", body: "Every report parsed for problem type, severity, language, and a suggested action." },
          { icon: Users, title: "Smart Volunteer Match", body: "Skill + proximity routing dispatches the right person, not just anyone." },
          { icon: ShieldCheck, title: "Trust Score", body: "Image, geo-match, and history combine into a verified-or-not score." },
          { icon: MapPin, title: "Live Map", body: "See every signal in your city, color-coded by severity in real time." },
          { icon: Zap, title: "Instant Notifications", body: "Volunteers alerted via simulated SMS, email and WhatsApp the moment they're picked." },
          { icon: Sparkles, title: "Rewards & Levels", body: "Earn points, climb the leaderboard, unlock badges. Civic action, gamified." },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="glass rounded-2xl p-6 hover:glow transition">
            <Icon className="h-8 w-8 text-primary mb-3" />
            <h3 className="font-semibold text-lg">{title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
