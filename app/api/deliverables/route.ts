import { NextRequest, NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";

function fallbackSvg(brief: string): string {
  const letter = brief.trim().charAt(0).toUpperCase() || "N";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#0a0a0b" rx="16"/><circle cx="100" cy="100" r="70" fill="none" stroke="rgb(52,211,153)" stroke-width="4"/><text x="100" y="118" font-family="sans-serif" font-size="64" font-weight="bold" fill="rgb(52,211,153)" text-anchor="middle">${letter}</text></svg>`;
}

const DEFAULT_WIREFRAME = {
  hero: {
    headline: "The Future Starts Here",
    subheadline: "A powerful platform built for modern teams",
    ctaText: "Get Started Free",
  },
  socialProof: [
    { metric: "10,000+", description: "Active users" },
    { metric: "99.9%", description: "Uptime SLA" },
    { metric: "4.9★", description: "Average rating" },
  ],
  features: [
    { title: "Fast & Reliable", description: "Built for performance at scale" },
    { title: "Easy to Use", description: "Intuitive interface, no training needed" },
    { title: "Secure by Default", description: "Enterprise-grade security built in" },
    { title: "Integrations", description: "Connect with your existing tools" },
  ],
  finalCta: {
    headline: "Ready to get started?",
    buttonText: "Start Free Trial",
  },
};

function parseTaglines(text: string): string[] {
  try {
    const match = text.match(/\[[\s\S]*?\]/);
    if (match) {
      const parsed = JSON.parse(match[0]) as unknown;
      if (Array.isArray(parsed)) {
        return parsed
          .filter((x): x is string => typeof x === "string")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 5);
      }
    }
  } catch {
    /* fall through */
  }
  return [
    "Powering the future, one step at a time.",
    "Built different. Built for you.",
    "Where vision meets velocity.",
    "Simplicity is the ultimate sophistication.",
    "The platform that works as hard as you do.",
  ];
}

function parseSvg(text: string): string | null {
  const match = text.match(/<svg[\s\S]*?<\/svg>/i);
  return match ? match[0] : null;
}

function parseWireframe(text: string): object | null {
  try {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]) as object;
  } catch {
    /* fall through */
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const brief =
      typeof body.brief === "string" ? body.brief.slice(0, 500) : "";
    const keywords: string[] = Array.isArray(body.keywords)
      ? (body.keywords as string[]).slice(0, 5)
      : [];

    if (!brief.trim()) {
      return NextResponse.json({ error: "Brief is required" }, { status: 400 });
    }

    const kwStr = keywords.join(", ") || "branding, design, marketing";

    const [taglinesRaw, logoRaw, wireframeRaw] = await Promise.all([
      callGroq(
        `You are an expert copywriter. Based on this brief: '${brief}', generate exactly 5 tagline options. Return ONLY a JSON array of strings. Each tagline should be under 8 words, punchy, and memorable.`,
        { maxTokens: 200, raw: true }
      ).catch(() => ""),

      callGroq(
        `You are a logo designer. Based on this brief: '${brief}' and keywords: ${kwStr}, generate SVG code for a simple, modern logo. Use only basic SVG shapes (circles, rects, paths, text). Use a dark background (#0a0a0b) with accent color rgb(52,211,153). The SVG must have width="200" height="200" viewBox="0 0 200 200". Return ONLY valid SVG code starting with <svg, no markdown fences, no explanation.`,
        { maxTokens: 600, raw: true }
      ).catch(() => ""),

      callGroq(
        `You are a UX designer. Based on this brief: '${brief}', generate a landing page wireframe as a JSON object with this exact structure: {"hero":{"headline":"string","subheadline":"string","ctaText":"string"},"socialProof":[{"metric":"string","description":"string"}],"features":[{"title":"string","description":"string"}],"finalCta":{"headline":"string","buttonText":"string"}}. Return ONLY valid JSON, no explanation, no markdown.`,
        { maxTokens: 500, raw: true }
      ).catch(() => ""),
    ]);

    return NextResponse.json({
      taglines: parseTaglines(taglinesRaw),
      logoSvg: parseSvg(logoRaw) ?? fallbackSvg(brief),
      wireframe: parseWireframe(wireframeRaw) ?? DEFAULT_WIREFRAME,
    });
  } catch (err) {
    console.error("Deliverables API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate deliverables",
      },
      { status: 500 }
    );
  }
}
