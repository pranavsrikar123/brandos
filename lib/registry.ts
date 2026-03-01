export type AgentIcon = "pen" | "palette" | "branch" | "layers" | "megaphone" | "presentation" | "search" | "video";

export interface Agent {
  id: string;
  name: string;
  role: string;
  icon: AgentIcon;
  skills: string[];
  successRate: number;
  pricePerTask: number;
  tasksCompleted: number;
  avgRating: number;
  totalEarnings: number;
  failureRate: number;
  lastActive: string;
}

export interface AgentWithScore extends Agent {
  fitScore: number;
}

const AGENTS: Agent[] = [
  {
    id: "copy-agent",
    name: "Copy-Agent",
    role: "Copywriting Expert",
    icon: "pen",
    skills: ["copywriting", "tagline", "headline", "brand-voice", "messaging"],
    successRate: 0.94,
    pricePerTask: 45,
    tasksCompleted: 1247,
    avgRating: 4.8,
    totalEarnings: 56115,
    failureRate: 0.06,
    lastActive: "2m ago",
  },
  {
    id: "design-agent",
    name: "Design-Agent",
    role: "Visual Identity Specialist",
    icon: "palette",
    skills: ["logo", "brand-identity", "visual-design", "color-palette", "typography"],
    successRate: 0.91,
    pricePerTask: 65,
    tasksCompleted: 892,
    avgRating: 4.7,
    totalEarnings: 57980,
    failureRate: 0.09,
    lastActive: "8m ago",
  },
  {
    id: "funnel-agent",
    name: "Funnel-Agent",
    role: "Conversion Architect",
    icon: "layers",
    skills: ["landing-page", "funnel", "conversion", "wireframe", "cta"],
    successRate: 0.89,
    pricePerTask: 55,
    tasksCompleted: 734,
    avgRating: 4.6,
    totalEarnings: 40370,
    failureRate: 0.11,
    lastActive: "15m ago",
  },
  {
    id: "strategy-agent",
    name: "Strategy-Agent",
    role: "Go-to-Market Strategist",
    icon: "branch",
    skills: ["go-to-market", "positioning", "market-research", "competitor-analysis"],
    successRate: 0.88,
    pricePerTask: 75,
    tasksCompleted: 521,
    avgRating: 4.7,
    totalEarnings: 39075,
    failureRate: 0.12,
    lastActive: "1h ago",
  },
  {
    id: "social-agent",
    name: "Social-Agent",
    role: "Social Media Specialist",
    icon: "megaphone",
    skills: ["social-media", "linkedin", "twitter", "content-calendar"],
    successRate: 0.92,
    pricePerTask: 40,
    tasksCompleted: 1563,
    avgRating: 4.5,
    totalEarnings: 62520,
    failureRate: 0.08,
    lastActive: "5m ago",
  },
  {
    id: "deck-agent",
    name: "Deck-Agent",
    role: "Presentation Designer",
    icon: "presentation",
    skills: ["pitch-deck", "presentation", "investor-slides", "storytelling"],
    successRate: 0.9,
    pricePerTask: 60,
    tasksCompleted: 612,
    avgRating: 4.8,
    totalEarnings: 36720,
    failureRate: 0.10,
    lastActive: "32m ago",
  },
  {
    id: "seo-agent",
    name: "SEO-Agent",
    role: "Search Optimization Expert",
    icon: "search",
    skills: ["seo", "keywords", "meta-tags", "content-optimization"],
    successRate: 0.87,
    pricePerTask: 50,
    tasksCompleted: 445,
    avgRating: 4.4,
    totalEarnings: 22250,
    failureRate: 0.13,
    lastActive: "2h ago",
  },
  {
    id: "video-agent",
    name: "Video-Agent",
    role: "Motion & Video Specialist",
    icon: "video",
    skills: ["video", "animation", "motion-graphics", "explainer"],
    successRate: 0.85,
    pricePerTask: 80,
    tasksCompleted: 298,
    avgRating: 4.6,
    totalEarnings: 23840,
    failureRate: 0.15,
    lastActive: "3h ago",
  },
];

function normalizeKeyword(k: string): string {
  return k.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

function getKeywordMatches(keywords: string[], skills: string[]): number {
  const normalizedKeywords = keywords.map(normalizeKeyword);
  const normalizedSkills = skills.map(normalizeKeyword);

  let matches = 0;
  for (const kw of normalizedKeywords) {
    for (const skill of normalizedSkills) {
      if (skill.includes(kw) || kw.includes(skill)) {
        matches++;
        break;
      }
    }
  }
  return matches;
}

export function selectAgents(keywords: string[], topN: number = 3): AgentWithScore[] {
  const totalKeywords = Math.max(keywords.length, 1);

  const scored: AgentWithScore[] = AGENTS.map((agent) => {
    const matches = getKeywordMatches(keywords, agent.skills);
    const relevance = matches / totalKeywords;
    const fitScore = (agent.successRate / agent.pricePerTask) * relevance * 2500;
    return { ...agent, fitScore };
  });

  const withMatches = scored.filter((a) => a.fitScore > 0).sort((a, b) => b.fitScore - a.fitScore);
  const withoutMatches = scored.filter((a) => a.fitScore === 0).sort((a, b) => b.avgRating - a.avgRating);

  const selected: AgentWithScore[] = [...withMatches];
  while (selected.length < topN && withoutMatches.length > 0) {
    const next = withoutMatches.shift()!;
    if (!selected.find((a) => a.id === next.id)) {
      selected.push({ ...next, fitScore: next.avgRating * 100 });
    }
  }

  return selected.slice(0, topN);
}

export function getAgentById(id: string): Agent | undefined {
  return AGENTS.find((a) => a.id === id);
}

export function getAllAgents(): Agent[] {
  return [...AGENTS];
}
