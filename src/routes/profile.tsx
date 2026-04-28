import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useIssues, useProfile } from "@/lib/data";
import { Badge } from "@/components/ui/badge";
import { Award, Mail, Phone, Star, Trophy, Zap } from "lucide-react";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile — AI CrowdSense" }] }),
  component: Profile,
});

function Profile() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  const profile = useProfile(user?.id);
  const { issues } = useIssues();
  const mine = issues.filter((i) => i.user_id === user?.id);

  if (!user || !profile) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;

  const nextLevel = profile.level * 50;
  const progress = Math.min(100, (profile.points / nextLevel) * 100);

  const badges: { name: string; earned: boolean; icon: React.ComponentType<{className?:string}> }[] = [
    { name: "First Report", earned: mine.length >= 1, icon: Zap },
    { name: "Verified Reporter", earned: mine.some(i=>i.verified), icon: Award },
    { name: "Citizen Hero", earned: mine.length >= 5, icon: Trophy },
    { name: "Community Legend", earned: profile.points >= 200, icon: Star },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 space-y-6">
      <div className="glass rounded-2xl p-6 flex flex-wrap items-center gap-6">
        <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground font-display text-3xl font-bold glow">
          {profile.name?.[0]?.toUpperCase() ?? "?"}
        </div>
        <div className="flex-1 min-w-[220px]">
          <h1 className="font-display text-3xl font-bold">{profile.name}</h1>
          <div className="flex flex-wrap gap-3 mt-1 text-sm text-muted-foreground">
            {profile.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{profile.email}</span>}
            {profile.mobile && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{profile.mobile}</span>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-4xl font-display font-bold text-gradient">{profile.points}</div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Total points</div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="font-semibold">Level {profile.level}</span>
          <span className="text-sm text-muted-foreground">{profile.points} / {nextLevel}</span>
        </div>
        <div className="h-3 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary to-accent" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl font-bold mb-3">Badges</h2>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
          {badges.map(({ name, earned, icon: Icon }) => (
            <div key={name} className={`glass rounded-xl p-4 text-center ${earned ? "" : "opacity-40"}`}>
              <Icon className={`h-8 w-8 mx-auto mb-2 ${earned ? "text-accent" : "text-muted-foreground"}`} />
              <div className="text-sm font-medium">{name}</div>
              <div className="text-xs text-muted-foreground mt-1">{earned ? "Earned" : "Locked"}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl font-bold mb-3">Your reports ({mine.length})</h2>
        <div className="space-y-2">
          {mine.length === 0 && <p className="text-muted-foreground text-sm">You haven't reported anything yet.</p>}
          {mine.map((i) => (
            <div key={i.id} className="glass rounded-xl p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{i.title}</div>
                <div className="text-xs text-muted-foreground">{new Date(i.created_at).toLocaleString()}</div>
              </div>
              <Badge variant={i.severity === "High" ? "destructive" : "secondary"}>{i.severity}</Badge>
              <Badge variant="outline">{i.status}</Badge>
              {i.verified && <Badge className="bg-success/20 text-success border-success/40">✓ Verified</Badge>}
              <span className="text-xs text-muted-foreground">Trust {i.trust_score}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
