import { getAllAgents, type AgentWithScore } from "@/lib/registry";
import { callGroq } from "@/lib/groq";

export interface RawWorkstream {
  name: string;
  description: string;
  requiredSkills: string[];
}

export interface WorkstreamPlan {
  id: string;
  name: string;
  description: string;
  requiredSkills: string[];
  dependsOn: string[];
  assignedAgent: AgentWithScore;
  runnerUp: { name: string; adjustedScore: number } | null;
  criticalPathWeight: number;
  baseScore: number;
  adjustedScore: number;
  candidateCount: number;
  creditsAllocated: number;
  transactionId: string;
  status: "pending" | "active" | "complete" | "failed";
}

function normalizeSkill(k: string): string {
  return k.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

function computeRelevance(requiredSkills: string[], agentSkills: string[]): number {
  if (requiredSkills.length === 0) return 0.5;
  const normReq = requiredSkills.map(normalizeSkill);
  const normAgent = agentSkills.map(normalizeSkill);
  let matches = 0;
  for (const req of normReq) {
    for (const skill of normAgent) {
      if (skill.includes(req) || req.includes(skill)) { matches++; break; }
    }
  }
  return Math.max(matches / normReq.length, 0.1);
}

// STAGE 2 + 3: Decompose raw workstreams and procure best agents with critical-path scoring
export function buildWorkstreamPlans(rawWorkstreams: RawWorkstream[]): WorkstreamPlan[] {
  const agents = getAllAgents();

  // Assign sequential IDs and linear dependencies: ws[i] depends on ws[i-1]
  const withIds = rawWorkstreams.slice(0, 4).map((ws, i) => ({
    ...ws,
    id: `ws-${i}`,
    dependsOn: i > 0 ? [`ws-${i - 1}`] : ([] as string[]),
  }));

  // Count downstream dependents to compute critical-path weights
  const dependentCount = new Map<string, number>();
  for (const ws of withIds) {
    if (!dependentCount.has(ws.id)) dependentCount.set(ws.id, 0);
    for (const dep of ws.dependsOn) {
      dependentCount.set(dep, (dependentCount.get(dep) ?? 0) + 1);
    }
  }

  return withIds.map((ws) => {
    const depCount = dependentCount.get(ws.id) ?? 0;
    // STAGE 3c: Critical-path weight — tasks with dependents weighted higher
    const criticalPathWeight = depCount >= 2 ? 2.0 : depCount === 1 ? 1.5 : 1.0;

    const evaluated = agents
      .map((agent) => {
        const relevance = computeRelevance(ws.requiredSkills, agent.skills);
        const base = (agent.successRate / agent.pricePerTask) * relevance * 2500;
        // Adjusted score uses successRate^cpw to reward reliability on critical paths
        const adjusted =
          (Math.pow(agent.successRate, criticalPathWeight) / agent.pricePerTask) *
          relevance *
          2500;
        return { agent, base, adjusted, relevance };
      })
      .sort((a, b) => b.adjusted - a.adjusted);

    const winner = evaluated[0];
    const runnerUpEntry = evaluated[1];

    const txnNum = String(Math.floor(Math.random() * 900) + 100).padStart(3, "0");

    return {
      id: ws.id,
      name: ws.name,
      description: ws.description,
      requiredSkills: ws.requiredSkills,
      dependsOn: ws.dependsOn,
      assignedAgent: { ...winner.agent, fitScore: winner.adjusted },
      runnerUp: runnerUpEntry
        ? { name: runnerUpEntry.agent.name, adjustedScore: runnerUpEntry.adjusted }
        : null,
      criticalPathWeight,
      baseScore: winner.base,
      adjustedScore: winner.adjusted,
      candidateCount: agents.length,
      creditsAllocated: winner.agent.pricePerTask,
      transactionId: `TXN-${txnNum}`,
      status: "pending" as const,
    };
  });
}

// STAGE 1: Call Groq to decompose brief into raw workstreams
export async function decomposeWorkstreams(brief: string): Promise<RawWorkstream[]> {
  const prompt = `You are a project supervisor. Break this brief into 3-4 workstreams. Return ONLY a valid JSON array, no markdown, no explanation.

Brief: "${brief.slice(0, 400)}"

Format (example): [{"name":"Brand Identity","description":"Visual identity and logo","requiredSkills":["logo","brand-identity","visual-design"]}]
Keep names to 2-3 words max. requiredSkills should match agent capabilities like: copywriting, tagline, brand-voice, logo, brand-identity, visual-design, landing-page, funnel, wireframe, pitch-deck, seo, social-media, go-to-market.`;

  try {
    const raw = await callGroq(prompt, { maxTokens: 400, raw: true });
    const match = raw.match(/\[[\s\S]*\]/);
    if (match) {
      const parsed = JSON.parse(match[0]) as unknown[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(0, 4).map((ws: unknown) => {
          const w = ws as { name?: unknown; description?: unknown; requiredSkills?: unknown };
          return {
            name: String(w.name ?? "Workstream"),
            description: String(w.description ?? ""),
            requiredSkills: Array.isArray(w.requiredSkills)
              ? w.requiredSkills.map(String)
              : [],
          };
        });
      }
    }
  } catch {
    /* fall through to defaults */
  }

  return [
    { name: "Copywriting", description: "Brand voice and key messaging", requiredSkills: ["copywriting", "tagline", "brand-voice"] },
    { name: "Brand Identity", description: "Visual identity and logo design", requiredSkills: ["logo", "brand-identity", "visual-design"] },
    { name: "Conversion Funnel", description: "Landing page and conversion flow", requiredSkills: ["landing-page", "funnel", "wireframe"] },
  ];
}
