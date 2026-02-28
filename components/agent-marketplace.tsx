"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Pen,
  Palette,
  GitBranch,
  Layers,
  Megaphone,
  Presentation,
  Search,
  Video,
  Star,
} from "lucide-react";
import { getAllAgents } from "@/lib/registry";
import type { AgentIcon } from "@/lib/registry";

const iconMap: Record<AgentIcon, React.ComponentType<{ className?: string }>> = {
  pen: Pen,
  palette: Palette,
  branch: GitBranch,
  layers: Layers,
  megaphone: Megaphone,
  presentation: Presentation,
  search: Search,
  video: Video,
};

function AgentIconEl({ icon }: { icon: AgentIcon }) {
  const Icon = iconMap[icon] ?? Pen;
  return <Icon className="h-5 w-5 text-[rgb(52,211,153)]" aria-hidden />;
}

export function AgentMarketplace() {
  const agents = useMemo(() => getAllAgents(), []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Agent Marketplace</h1>
        <p className="mt-1 text-[rgb(160,160,170)]">
          Browse and discover specialized AI agents for your projects.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="group rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,26)] p-5 transition-all hover:border-[rgb(52,211,153)]/30 hover:bg-[rgb(28,28,32)]"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[rgb(35,35,38)]">
                  <AgentIconEl icon={agent.icon} />
                </div>
                <div>
                  <h3 className="font-medium text-white">{agent.name}</h3>
                  <p className="text-xs text-[rgb(160,160,170)]">{agent.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-1" aria-label={`Rating: ${agent.avgRating}`}>
                <Star className="h-3.5 w-3.5 fill-[rgb(245,158,11)] text-[rgb(245,158,11)]" aria-hidden />
                <span className="text-sm font-medium text-white">
                  {agent.avgRating}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {agent.skills.slice(0, 4).map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="text-xs font-normal"
                >
                  {skill}
                </Badge>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[rgb(55,55,60)] pt-4">
              <span className="text-sm text-[rgb(160,160,170)]">
                {agent.tasksCompleted} tasks
              </span>
              <span className="font-medium text-[rgb(52,211,153)]">
                {agent.pricePerTask} credits
              </span>
            </div>

            <div className="mt-2">
              <div className="h-1 w-full rounded-full bg-[rgb(35,35,38)]">
                <div
                  className="h-1 rounded-full bg-[rgb(52,211,153)] transition-all"
                  style={{ width: `${agent.successRate * 100}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-[rgb(100,100,110)]">
                {Math.round(agent.successRate * 100)}% success rate
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
