import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().min(1).max(4000),
});

export type IssueAnalysis = {
  problem_type: string;
  severity: "High" | "Medium" | "Low";
  summary: string;
  suggested_action: string;
  required_volunteer: string;
  language: string;
  fallback?: boolean;
};

const FALLBACK = (title: string, desc: string): IssueAnalysis => {
  const text = (title + " " + desc).toLowerCase();
  let problem_type = "general";
  let required_volunteer = "general";
  if (/water|leak|pipe|drain|flood/.test(text)) { problem_type = "water"; required_volunteer = "water"; }
  else if (/garbage|trash|waste|sewage|sanit/.test(text)) { problem_type = "sanitation"; required_volunteer = "sanitation"; }
  else if (/light|electric|wire|power|pole/.test(text)) { problem_type = "electrical"; required_volunteer = "electrical"; }
  else if (/road|pothole|traffic|street/.test(text)) { problem_type = "roads"; required_volunteer = "roads"; }
  else if (/medical|injur|hospital|hurt|sick/.test(text)) { problem_type = "medical"; required_volunteer = "medical"; }
  else if (/safety|crime|fire|danger/.test(text)) { problem_type = "safety"; required_volunteer = "safety"; }

  const severity: IssueAnalysis["severity"] = /urgent|severe|emergency|danger|injur|fire|flood/.test(text)
    ? "High" : /minor|small|slow/.test(text) ? "Low" : "Medium";

  return {
    problem_type,
    severity,
    summary: title.slice(0, 140),
    suggested_action: `Dispatch a ${required_volunteer} volunteer to inspect and resolve the reported issue.`,
    required_volunteer,
    language: "en",
    fallback: true,
  };
};

export const analyzeIssue = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data }): Promise<IssueAnalysis> => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return FALLBACK(data.title, data.description);

    const prompt = `You are an AI civic-issue analyst for an Indian community platform.
Analyze the report below and respond with ONLY a strict JSON object (no markdown, no prose) with this exact schema:
{
  "problem_type": string (e.g. sanitation, water, electrical, roads, medical, safety, general),
  "severity": "High" | "Medium" | "Low",
  "summary": string (one concise sentence under 160 chars),
  "suggested_action": string (specific actionable next step under 220 chars),
  "required_volunteer": string (one of: sanitation, water, electrical, roads, medical, safety, general),
  "language": string (ISO code: en, hi, kn — auto-detect)
}

Title: ${data.title}
Description: ${data.description}`;

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.3 },
          }),
        }
      );
      if (!res.ok) {
        console.error("Gemini error", res.status, await res.text());
        return FALLBACK(data.title, data.description);
      }
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return FALLBACK(data.title, data.description);
      const parsed = JSON.parse(text);
      return {
        problem_type: String(parsed.problem_type ?? "general"),
        severity: ["High", "Medium", "Low"].includes(parsed.severity) ? parsed.severity : "Medium",
        summary: String(parsed.summary ?? data.title).slice(0, 200),
        suggested_action: String(parsed.suggested_action ?? "Investigate and resolve."),
        required_volunteer: String(parsed.required_volunteer ?? "general"),
        language: String(parsed.language ?? "en"),
      };
    } catch (e) {
      console.error("Gemini exception", e);
      return FALLBACK(data.title, data.description);
    }
  });
