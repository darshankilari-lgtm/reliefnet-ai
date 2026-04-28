import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useAuth } from "@/lib/auth";
import { useIssues, useLeaderboard } from "@/lib/data";
import { randomQuote } from "@/lib/quotes";
import { IssueMap } from "@/components/IssueMap";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertTriangle, CheckCircle2, Clock, PlusCircle, Quote, Trophy, Users, Sparkles } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — AI CrowdSense" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  const { issues } = useIssues();
  const board = useLeaderboard();
  const quote = useMemo(() => randomQuote(), []);

  const total = issues.length;
  const resolved = issues.filter((i) => i.status === "resolved").length;
  const open = issues.filter((i) => i.status === "open").length;
  const high = issues.filter((i) => i.severity === "High").length;

  const pins = issues.map((i) => ({
    id: i.id, lat: i.lat, lng: i.lng, title: i.title,
    severity: i.severity ?? "Medium", status: i.status,
    volunteer: i.volunteer?.name ?? null,
  }));

  if (!user) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 space-y-8">
      {/* Quote banner */}
      <div className="glass rounded-2xl p-5 flex items-start gap-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/20 text-accent">
          <Quote className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm md:text-base italic">"{quote.text}"</p>
          <p className="mt-1 text-xs text-muted-foreground">— {quote.author}</p>
        </div>
        <Link to="/submit"><Button size="sm" className="bg-gradient-to-r from-primary to-accent text-primary-foreground"><PlusCircle className="h-4 w-4 mr-1" />Report</Button></Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Activity} label="Total reports" value={total} hue="primary" />
        <Stat icon={AlertTriangle} label="High severity" value={high} hue="danger" />
        <Stat icon={Clock} label="Open" value={open} hue="warning" />
        <Stat icon={CheckCircle2} label="Resolved" value={resolved} hue="success" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Map */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">Live signal map</h2>
            <Link to="/map" className="text-sm text-primary hover:underline">Full view →</Link>
          </div>
          <IssueMap pins={pins} height={420} />
        </div>

        {/* Leaderboard */}
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-bold flex items-center gap-2"><Trophy className="h-6 w-6 text-accent" />Leaderboard</h2>
          <div className="glass rounded-2xl p-4 space-y-2">
            {board.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No contributors yet — be the first!</p>}
            {board.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
                <div className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${
                  i === 0 ? "bg-warning text-background" : i === 1 ? "bg-muted-foreground/30" : i === 2 ? "bg-accent/40" : "bg-muted"
                }`}>{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className="text-xs text-muted-foreground">Lvl {p.level}</div>
                </div>
                <div className="text-sm font-bold text-primary">{p.points}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity feed */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl font-bold flex items-center gap-2"><Sparkles className="h-6 w-6 text-primary" />Activity feed</h2>
        <div className="grid gap-3">
          {issues.slice(0, 6).map((i) => (
            <div key={i.id} className="glass rounded-xl p-4 flex flex-wrap items-start gap-3">
              <div className={`grid h-10 w-10 place-items-center rounded-lg ${
                i.severity === "High" ? "bg-danger/20 text-danger" : i.severity === "Low" ? "bg-success/20 text-success" : "bg-warning/20 text-warning"
              }`}><Users className="h-5 w-5" /></div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold truncate">{i.title}</span>
                  <Badge variant="outline" className="border-primary/40 text-primary">{i.problem_type}</Badge>
                  <Badge variant={i.severity === "High" ? "destructive" : "secondary"}>{i.severity}</Badge>
                  {i.verified && <Badge className="bg-success/20 text-success border-success/40">Verified</Badge>}
                </div>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{i.summary || i.description}</p>
                {i.volunteer && (
                  <p className="text-xs text-primary mt-1">→ Assigned to {i.volunteer.name} ({i.volunteer.skill})</p>
                )}
              </div>
              <div className="text-xs text-muted-foreground whitespace-nowrap">
                {new Date(i.created_at).toLocaleString()}
              </div>
            </div>
          ))}
          {issues.length === 0 && (
            <div className="glass rounded-xl p-10 text-center text-muted-foreground">
              No reports yet. <Link to="/submit" className="text-primary hover:underline">Submit the first one →</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, hue }: { icon: React.ComponentType<{className?:string}>; label: string; value: number; hue: "primary"|"danger"|"warning"|"success" }) {
  const map = {
    primary: "text-primary bg-primary/15",
    danger: "text-danger bg-danger/15",
    warning: "text-warning bg-warning/15",
    success: "text-success bg-success/15",
  };
  return (
    <div className="glass rounded-2xl p-5 flex items-center gap-4">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${map[hue]}`}><Icon className="h-6 w-6" /></div>
      <div>
        <div className="text-3xl font-display font-bold">{value}</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
