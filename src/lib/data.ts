import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Issue = Tables<"issues"> & { volunteer?: Tables<"volunteers"> | null };

export function useIssues() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const { data } = await supabase
        .from("issues")
        .select("*, volunteer:volunteers!issues_assigned_volunteer_id_fkey(*)")
        .order("created_at", { ascending: false });
      if (mounted && data) {
        setIssues(data as Issue[]);
        setLoading(false);
      }
    };
    load();

    const channel = supabase
      .channel("issues-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "issues" }, () => load())
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(channel); };
  }, []);

  return { issues, loading };
}

export function useLeaderboard() {
  const [rows, setRows] = useState<Tables<"profiles">[]>([]);
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("profiles").select("*").order("points", { ascending: false }).limit(10);
      if (data) setRows(data);
    };
    load();
    const channel = supabase
      .channel("profiles-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);
  return rows;
}

export function useProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<Tables<"profiles"> | null>(null);
  useEffect(() => {
    if (!userId) return;
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle().then(({ data }) => setProfile(data));
  }, [userId]);
  return profile;
}
