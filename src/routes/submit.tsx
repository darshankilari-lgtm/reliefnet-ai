import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { IssueMap } from "@/components/IssueMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { HUBLI, haversineKm, readExifGps } from "@/lib/geo";
import { analyzeIssue, type IssueAnalysis } from "@/server/ai.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Brain, Camera, Loader2, MapPin, Send, ShieldCheck, Sparkles } from "lucide-react";

export const Route = createFileRoute("/submit")({
  head: () => ({ meta: [{ title: "Submit issue — AI CrowdSense" }] }),
  component: Submit,
});

function Submit() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [user, loading, navigate]);

  const analyze = useServerFn(analyzeIssue);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const [exif, setExif] = useState<{ lat: number; lng: number } | null>(null);
  const [analysis, setAnalysis] = useState<IssueAnalysis | null>(null);
  const [step, setStep] = useState<"idle" | "analyzing" | "submitting">("idle");

  useEffect(() => {
    if (!file) { setPreviewUrl(null); setExif(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    readExifGps(file).then(setExif);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return toast.error("Geolocation unavailable");
    navigator.geolocation.getCurrentPosition(
      (p) => setPicked({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => toast.error("Could not get location — pick on map"),
    );
  };

  const runAnalysis = async () => {
    if (!title.trim() || !description.trim()) return toast.error("Add a title and description first");
    setStep("analyzing");
    try {
      const result = await analyze({ data: { title, description } });
      setAnalysis(result);
      toast.success(result.fallback ? "Analyzed (offline fallback)" : "Gemini analysis complete");
    } catch {
      toast.error("Analysis failed");
    } finally {
      setStep("idle");
    }
  };

  const submit = async () => {
    if (!user) return;
    if (!title.trim() || !description.trim()) return toast.error("Title and description required");
    if (!file) return toast.error("Please attach a photo of the issue");
    if (!picked) return toast.error("Pick a location on the map");

    // Geo-verification using EXIF if present
    let trust = 50;
    let verified = false;
    if (exif) {
      const dist = haversineKm(exif, picked);
      if (dist > 1.5) {
        toast.error(`Photo location is ${dist.toFixed(1)} km from selected — please verify.`);
        return;
      }
      trust += 25;
      verified = true;
    }
    trust += 15; // image present
    if (analysis && !analysis.fallback) trust += 10;

    setStep("submitting");
    try {
      // Upload image
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("issue-images").upload(path, file, { upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("issue-images").getPublicUrl(path);

      // Ensure analysis (run if user skipped the button)
      const a = analysis ?? (await analyze({ data: { title, description } }));

      // Find best volunteer (skill match + nearest)
      const { data: vols } = await supabase.from("volunteers").select("*").eq("is_active", true);
      let chosen = null as null | NonNullable<typeof vols>[number];
      if (vols && vols.length) {
        const matching = vols.filter((v) => v.skill === a.required_volunteer);
        const pool = matching.length ? matching : vols;
        chosen = pool.reduce((best, v) => {
          const d = haversineKm({ lat: v.lat, lng: v.lng }, picked);
          if (!best || d < best.d) return { ...v, d };
          return best;
        }, null as null | (typeof pool[number] & { d: number }));
      }

      // Insert issue
      const { data: issue, error: insErr } = await supabase
        .from("issues")
        .insert({
          user_id: user.id,
          title, description,
          image_url: pub.publicUrl,
          lat: picked.lat, lng: picked.lng,
          language: a.language,
          problem_type: a.problem_type,
          severity: a.severity,
          summary: a.summary,
          suggested_action: a.suggested_action,
          required_volunteer: a.required_volunteer,
          status: chosen ? "assigned" : "open",
          trust_score: Math.min(100, trust),
          verified,
          assigned_volunteer_id: chosen?.id ?? null,
        })
        .select().single();
      if (insErr) throw insErr;

      // Notification log (simulated SMS/Email/WhatsApp)
      if (chosen && issue) {
        const msg = `New ${a.severity} ${a.problem_type} issue assigned: ${title}. Action: ${a.suggested_action}`;
        await supabase.from("notifications").insert([
          { volunteer_id: chosen.id, issue_id: issue.id, channel: "sms", message: msg },
          { volunteer_id: chosen.id, issue_id: issue.id, channel: "email", message: msg },
          { volunteer_id: chosen.id, issue_id: issue.id, channel: "whatsapp", message: msg },
        ]);
        toast.success(`Volunteer notified successfully — ${chosen.name}`);
      } else {
        toast.success("Issue submitted");
      }

      // Award points
      const { data: profile } = await supabase.from("profiles").select("points").eq("id", user.id).maybeSingle();
      const newPoints = (profile?.points ?? 0) + 10 + (verified ? 20 : 0);
      const newLevel = Math.max(1, Math.floor(newPoints / 50) + 1);
      await supabase.from("profiles").update({ points: newPoints, level: newLevel }).eq("id", user.id);

      navigate({ to: "/dashboard" });
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setStep("idle");
    }
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Report an issue</h1>
        <p className="text-muted-foreground text-sm">Our AI will analyze, classify, and dispatch the right volunteer instantly.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="glass rounded-2xl p-5 space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Open manhole on 5th cross" />
            </div>
            <div>
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue, severity, anything relevant…" />
            </div>
            <div>
              <Label>Photo evidence</Label>
              <label className="mt-1 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 p-6 cursor-pointer hover:border-primary transition">
                {previewUrl ? (
                  <img src={previewUrl} alt="preview" className="max-h-48 rounded-lg" />
                ) : (
                  <>
                    <Camera className="h-8 w-8 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Click to upload (JPEG with location helps verification)</span>
                  </>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              {exif && <p className="text-xs text-success mt-2 flex items-center gap-1"><ShieldCheck className="h-3 w-3" />EXIF GPS detected — used to verify your report</p>}
            </div>

            <Button type="button" variant="outline" onClick={runAnalysis} disabled={step !== "idle"} className="w-full">
              {step === "analyzing" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Brain className="h-4 w-4 mr-2" />}
              Analyze with Gemini
            </Button>

            {analysis && (
              <div className="rounded-xl bg-primary/10 border border-primary/30 p-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="font-semibold">AI Analysis</span>
                  {analysis.fallback && <Badge variant="outline">fallback</Badge>}
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="outline" className="border-primary/40">{analysis.problem_type}</Badge>
                  <Badge variant={analysis.severity === "High" ? "destructive" : "secondary"}>{analysis.severity}</Badge>
                  <Badge variant="outline">→ {analysis.required_volunteer}</Badge>
                  <Badge variant="outline">lang: {analysis.language}</Badge>
                </div>
                <p className="text-sm">{analysis.summary}</p>
                <p className="text-xs text-muted-foreground"><strong>Suggested:</strong> {analysis.suggested_action}</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Pinpoint location <span className="text-muted-foreground font-normal">(click on map)</span></Label>
            <Button type="button" size="sm" variant="ghost" onClick={useCurrentLocation}>
              <MapPin className="h-4 w-4 mr-1" /> Use my location
            </Button>
          </div>
          <IssueMap height={420} center={picked ?? HUBLI} onPick={setPicked} pickedLatLng={picked} />
          {picked && (
            <p className="text-xs text-muted-foreground">
              Selected: {picked.lat.toFixed(5)}, {picked.lng.toFixed(5)}
              {exif && ` • Photo ${haversineKm(exif, picked).toFixed(2)} km away`}
            </p>
          )}

          <Button onClick={submit} disabled={step !== "idle"} size="lg" className="w-full bg-gradient-to-r from-primary to-accent text-primary-foreground glow">
            {step === "submitting" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
            Submit report
          </Button>
        </div>
      </div>
    </div>
  );
}
