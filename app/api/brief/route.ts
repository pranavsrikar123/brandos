import { NextRequest, NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";
import { selectAgents } from "@/lib/registry";
import { decomposeWorkstreams, buildWorkstreamPlans } from "@/lib/supervisor";

function extractKeywords(text: string): string[] {
  try {
    const match = text.match(/\[[\s\S]*?\]/);
    if (match) {
      const parsed = JSON.parse(match[0]) as unknown;
      if (Array.isArray(parsed)) {
        return parsed
          .filter((x): x is string => typeof x === "string")
          .slice(0, 5)
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
  } catch {
    const parts = text.split(/[,;]/).map((s) => s.trim().replace(/^["'\[]|["'\] ]$/g, ""));
    return parts.filter(Boolean).slice(0, 5);
  }
  return [];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const brief = typeof body.brief === "string" ? body.brief : "";
    if (!brief.trim()) {
      return NextResponse.json({ error: "Brief is required" }, { status: 400 });
    }

    const keywordPrompt = `You are a project analyst. Given this brief, extract exactly 5 keywords describing deliverables and skills needed. Return ONLY a JSON array of strings, nothing else.

Brief: "${brief.slice(0, 500)}"

Example output: ["logo","tagline","landing-page","brand-voice","messaging"]`;

    // Run keyword extraction and workstream decomposition in parallel
    const [keywordRaw, rawWorkstreams] = await Promise.all([
      callGroq(keywordPrompt, { maxTokens: 150, raw: true }),
      decomposeWorkstreams(brief),
    ]);

    const keywords = extractKeywords(keywordRaw);
    const finalKeywords = keywords.length >= 2 ? keywords : ["branding", "messaging", "design"];

    const agents = selectAgents(finalKeywords, 3);
    const workstreams = buildWorkstreamPlans(rawWorkstreams);
    const totalCreditsEstimate = workstreams.reduce((sum, ws) => sum + ws.creditsAllocated, 0);

    return NextResponse.json({
      keywords: finalKeywords,
      agents,
      workstreams,
      totalCreditsEstimate,
    });
  } catch (err) {
    console.error("Brief API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to analyze brief" },
      { status: 500 }
    );
  }
}
