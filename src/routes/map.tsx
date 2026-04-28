import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useIssues } from "@/lib/data";
import { IssueMap } from "@/components/IssueMap";

export const Route = createFileRoute("/map")({
  head: () => ({ meta: [{ title: "Map view — AI CrowdSense" }] }),
  component: MapPage,
});

function MapPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  const { issues } = useIssues();
  const pins = issues.map((i) => ({
    id: i.id, lat: i.lat, lng: i.lng, title: i.title,
    severity: i.severity ?? "Medium", status: i.status, volunteer: i.volunteer?.name ?? null,
  }));

  if (!user) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 space-y-4">
      <div>
        <h1 className="font-display text-3xl font-bold">Map view</h1>
        <p className="text-muted-foreground text-sm">Hubli, Karnataka • Red = High • Yellow = Medium • Green = Low</p>
      </div>
      <IssueMap pins={pins} height={620} />

      <div className="glass rounded-xl p-4 grid sm:grid-cols-3 gap-3 text-sm">
        <Legend color="#ff4d5e" label="High severity" count={issues.filter(i=>i.severity==="High").length} />
        <Legend color="#facc15" label="Medium severity" count={issues.filter(i=>i.severity==="Medium").length} />
        <Legend color="#4ade80" label="Low severity" count={issues.filter(i=>i.severity==="Low").length} />
      </div>
    </div>
  );
}

function Legend({ color, label, count }: { color: string; label: string; count: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-4 w-4 rounded-full border-2 border-white" style={{ background: color }} />
      <span className="flex-1">{label}</span>
      <span className="font-bold">{count}</span>
    </div>
  );
}
