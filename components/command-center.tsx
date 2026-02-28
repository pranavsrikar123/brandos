"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Cpu,
  Play,
  Pause,
  ChevronRight,
  Coins,
  FileText,
} from "lucide-react";
import type { AgentWithScore } from "@/lib/registry";
import type { DeliverablesData } from "@/components/deliverables-gallery";

// ─── Types ────────────────────────────────────────────────────────────────────

interface LogEvent {
  id: number;
  agent: string;
  message: string;
  type: "supervisor" | "copy" | "design" | "funnel" | "system";
  timestamp: string;
  creditsUsed: number;
}

interface DisplayAgent extends AgentWithScore {
  status: "idle" | "active" | "complete";
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_BRIEF =
  "We are building a developer-first analytics platform. The brand should feel precise, technical, and trustworthy. Think Linear meets Stripe. We need a logo, a tagline, and a landing page wireframe. The tone is professional-minimalist. Target audience: technical founders and engineering leads at Series A startups.";

const CREDITS_BUDGET = 250;
const TOTAL_LOG_EVENTS = 20;
const FIT_SCORE_MAX = 80;

// ─── Log colour maps (v0 style) ───────────────────────────────────────────────

const logLabelColors: Record<LogEvent["type"], string> = {
  supervisor: "text-white/70",
  copy: "text-neon-indigo",
  design: "text-neon-emerald",
  funnel: "text-amber-400",
  system: "text-[rgb(160,160,170)]",
};

const logMessageColors: Record<LogEvent["type"], string> = {
  supervisor: "text-[rgb(160,160,170)]",
  copy: "text-neon-indigo",
  design: "text-neon-emerald",
  funnel: "text-amber-400",
  system: "text-[rgb(160,160,170)]",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function FitScoreRing({ score, max = FIT_SCORE_MAX }: { score: number; max?: number }) {
  const pct = Math.min(100, Math.round((score / max) * 100));
  const circumference = 2 * Math.PI * 18;
  const offset = circumference - (pct / 100) * circumference;
  return (
    <div className="relative flex h-12 w-12 items-center justify-center">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-[rgb(45,45,50)]"
        />
        <circle
          cx="20"
          cy="20"
          r="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-neon-emerald transition-all duration-700"
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-bold text-white">{pct}%</span>
    </div>
  );
}

function StatusIndicator({ status }: { status: DisplayAgent["status"] }) {
  if (status === "active") {
    return (
      <span className="relative flex h-2 w-2" aria-label="Active">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neon-emerald opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-neon-emerald" />
      </span>
    );
  }
  if (status === "complete") {
    return (
      <span
        className="inline-flex h-2 w-2 rounded-full bg-neon-emerald"
        aria-label="Complete"
      />
    );
  }
  return (
    <span
      className="inline-flex h-2 w-2 rounded-full bg-[rgb(160,160,170)]/50"
      aria-label="Idle"
    />
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface CommandCenterProps {
  onSprintStart?: () => void;
  onDeliverablesStart?: () => void;
  onDeliverables?: (data: DeliverablesData) => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function CommandCenter({ onSprintStart, onDeliverablesStart, onDeliverables }: CommandCenterProps) {
  const [brief, setBrief] = useState("");
  const [phase, setPhase] = useState<"idle" | "selecting" | "executing" | "done">("idle");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [agents, setAgents] = useState<DisplayAgent[]>([]);
  const [logs, setLogs] = useState<LogEvent[]>([]);
  const [creditsCommitted, setCreditsCommitted] = useState(0);
  const [totalCreditsEstimate, setTotalCreditsEstimate] = useState(0);

  const logContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Session memory — restore brief from localStorage after mount
  useEffect(() => {
    const saved = localStorage.getItem("brandos-brief");
    setBrief(saved ?? DEFAULT_BRIEF);
  }, []);

  // Auto-scroll execution log — scroll the container, NOT the page
  useEffect(() => {
    const el = logContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs]);

  const handleBriefChange = (val: string) => {
    setBrief(val);
    localStorage.setItem("brandos-brief", val);
  };

  const addSystemLog = useCallback((msg: string) => {
    setLogs((prev) => [
      ...prev,
      {
        id: prev.length,
        agent: "System",
        message: msg,
        type: "system",
        timestamp: new Date().toTimeString().slice(0, 8),
        creditsUsed: 0,
      },
    ]);
  }, []);

  const runSprint = useCallback(async () => {
    onSprintStart?.();
    setPhase("selecting");
    setKeywords([]);
    setAgents([]);
    setLogs([]);
    setCreditsCommitted(0);
    setTotalCreditsEstimate(0);
    abortRef.current = new AbortController();

    try {
      addSystemLog("Analyzing project brief...");
      const briefRes = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
        signal: abortRef.current.signal,
      });

      if (!briefRes.ok) {
        const err = await briefRes.json().catch(() => ({}));
        throw new Error(
          (err as { error?: string }).error || `Brief API error: ${briefRes.status}`
        );
      }

      const data = await briefRes.json();
      setKeywords(data.keywords || []);
      const withStatus: DisplayAgent[] = (data.agents || []).map((a: AgentWithScore) => ({
        ...a,
        status: "idle" as const,
      }));
      setAgents(withStatus);
      setTotalCreditsEstimate(data.totalCreditsEstimate || 0);
      addSystemLog(`Selected ${withStatus.length} agents. Starting execution...`);
      setPhase("executing");

      const briefEncoded = encodeURIComponent(brief);
      const executeRes = await fetch(`/api/execute?brief=${briefEncoded}`, {
        signal: abortRef.current.signal,
      });

      if (!executeRes.ok) {
        throw new Error(`Execute API error: ${executeRes.status}`);
      }

      const reader = executeRes.body?.getReader();
      if (!reader) throw new Error("No response body");

      const dec = new TextDecoder();
      let buf = "";

      setAgents((prev) => prev.map((a) => ({ ...a, status: "active" as const })));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";

        for (const part of parts) {
          const dataLine = part.split("\n").find((l) => l.startsWith("data: "));
          if (dataLine) {
            try {
              const parsed = JSON.parse(dataLine.slice(6));
              if (parsed.done) {
                setCreditsCommitted(parsed.totalCredits ?? 0);
                setPhase("done");
                setAgents((prev) =>
                  prev.map((a) => ({ ...a, status: "complete" as const }))
                );
                addSystemLog("Sprint complete.");
                addSystemLog("Compiling deliverables...");
                onDeliverablesStart?.();
                try {
                  const delivRes = await fetch("/api/deliverables", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ brief, keywords: data.keywords || [] }),
                  });
                  if (delivRes.ok) {
                    const delivData = (await delivRes.json()) as DeliverablesData;
                    onDeliverables?.(delivData);
                    addSystemLog("Deliverables ready — switch to the Deliverables tab.");
                  } else {
                    addSystemLog("Deliverables generation failed.");
                  }
                } catch {
                  addSystemLog("Deliverables generation skipped.");
                }
                return;
              }
              setLogs((prev) => [...prev, parsed]);
              if (parsed.creditsUsed != null) {
                setCreditsCommitted(parsed.creditsUsed);
              }
            } catch {
              // ignore parse errors
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        addSystemLog("Execution stopped by user.");
      } else {
        addSystemLog(`Error: ${(err as Error).message}`);
      }
      setPhase("idle");
      setAgents((prev) =>
        prev.map((a) => ({
          ...a,
          status: a.status === "active" ? ("idle" as const) : a.status,
        }))
      );
    }
  }, [brief, addSystemLog, onSprintStart, onDeliverablesStart, onDeliverables]);

  const stopSprint = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
  }, []);

  const isRunning = phase === "selecting" || phase === "executing";
  const commitPercent = Math.min((creditsCommitted / CREDITS_BUDGET) * 100, 100);

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Strategic Procurement
        </h1>
        <p className="text-sm text-[rgb(160,160,170)]">
          Define your vision. The Supervisor selects the best-fit agents and orchestrates
          execution.
        </p>
      </div>

      {/* Keywords */}
      {keywords.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {keywords.map((kw, i) => (
            <Badge
              key={i}
              variant="outline"
              className="border-neon-emerald/30 text-neon-emerald text-xs"
            >
              {kw}
            </Badge>
          ))}
        </div>
      )}

      {/* Two-column layout */}
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        {/* ── Left column: Brief + Resource ── */}
        <div className="flex flex-col gap-5">
          {/* Project Brief */}
          <div className="rounded-lg border border-[rgb(55,55,60)] bg-[rgb(30,30,32)] p-5">
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-[rgb(160,160,170)]" aria-hidden />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[rgb(160,160,170)]">
                Project Brief
              </h2>
            </div>
            <textarea
              value={brief}
              onChange={(e) => handleBriefChange(e.target.value)}
              rows={10}
              disabled={isRunning}
              className="w-full resize-none rounded-md border border-[rgb(55,55,60)] bg-[rgb(22,22,24)] p-3 font-mono text-xs leading-relaxed text-white placeholder:text-[rgb(100,100,110)] focus:border-neon-indigo focus:outline-none focus:ring-1 focus:ring-neon-indigo disabled:opacity-60"
              placeholder="Describe your product, brand vision, target audience, and desired deliverables..."
            />
            <div className="mt-3 flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                className="gap-1.5 bg-neon-emerald text-[rgb(22,22,24)] hover:bg-neon-emerald/90"
                onClick={runSprint}
                disabled={isRunning || !brief.trim()}
              >
                <Play className="h-3 w-3" aria-hidden />
                {phase === "selecting" ? "Analyzing..." : "Run Sprint"}
              </Button>
              {isRunning && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-[rgb(55,55,60)] text-[rgb(160,160,170)] hover:text-white"
                  onClick={stopSprint}
                  aria-label="Stop execution"
                >
                  <Pause className="h-3 w-3" aria-hidden />
                  Stop
                </Button>
              )}
              {phase === "done" && (
                <Badge
                  variant="outline"
                  className="border-neon-emerald/30 text-neon-emerald"
                >
                  Sprint Complete
                </Badge>
              )}
            </div>
          </div>

          {/* Resource Allocation */}
          <div className="rounded-lg border border-[rgb(55,55,60)] bg-[rgb(30,30,32)] p-5">
            <div className="mb-3 flex items-center gap-2">
              <Coins className="h-4 w-4 text-[rgb(160,160,170)]" aria-hidden />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[rgb(160,160,170)]">
                Resource Allocation
              </h2>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-2xl font-bold text-white">
                {creditsCommitted.toFixed(1)}
              </span>
              <span className="font-mono text-sm text-[rgb(160,160,170)]">
                / {CREDITS_BUDGET} credits
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[rgb(45,45,50)]">
              <div
                className="h-full rounded-full bg-neon-emerald transition-all duration-700 ease-out"
                style={{ width: `${commitPercent}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-[rgb(160,160,170)]">
              <span>{commitPercent.toFixed(0)}% committed</span>
              <span>
                {Math.max(0, CREDITS_BUDGET - creditsCommitted).toFixed(1)} remaining
              </span>
            </div>
            {totalCreditsEstimate > 0 && (
              <p className="mt-2 text-[10px] text-[rgb(100,100,110)]">
                Estimate: {totalCreditsEstimate} credits
              </p>
            )}
          </div>
        </div>

        {/* ── Right column: Workforce + Log ── */}
        <div className="flex flex-col gap-5">
          {/* Workforce Selection */}
          <div className="rounded-lg border border-[rgb(55,55,60)] bg-[rgb(30,30,32)] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[rgb(160,160,170)]" aria-hidden />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[rgb(160,160,170)]">
                  Workforce Selection
                </h2>
              </div>
              <Badge
                variant="outline"
                className="border-[rgb(55,55,60)] text-[10px] text-[rgb(160,160,170)]"
              >
                {agents.length > 0 ? `${agents.length} Best-Fit Agents` : "Awaiting Brief"}
              </Badge>
            </div>

            {agents.length === 0 ? (
              <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[rgb(55,55,60)]">
                <p className="font-mono text-xs text-[rgb(100,100,110)]">
                  {phase === "selecting"
                    ? "Analyzing brief & selecting agents..."
                    : "Submit a brief to begin agent selection"}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="flex flex-col items-center gap-3 rounded-lg border border-[rgb(55,55,60)] bg-[rgb(22,22,24)] p-4 transition-colors hover:border-neon-indigo/20"
                  >
                    <FitScoreRing score={agent.fitScore} />
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <StatusIndicator status={agent.status} />
                        <span className="text-sm font-semibold text-white">
                          {agent.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[rgb(160,160,170)]">{agent.role}</p>
                    </div>
                    <div className="flex w-full items-center justify-between border-t border-[rgb(55,55,60)] pt-2 text-[10px] text-[rgb(160,160,170)]">
                      <span>{agent.tasksCompleted.toLocaleString()} tasks</span>
                      <span>{agent.avgRating} avg</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Execution Log */}
          <div className="flex flex-1 flex-col rounded-lg border border-[rgb(55,55,60)] bg-[rgb(22,22,24)]">
            <div className="flex items-center justify-between border-b border-[rgb(55,55,60)] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  {isRunning ? (
                    <>
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neon-emerald opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-neon-emerald" />
                    </>
                  ) : (
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[rgb(160,160,170)]/50" />
                  )}
                </span>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[rgb(160,160,170)]">
                  Execution Log
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[rgb(160,160,170)]">
                {logs.length} / {TOTAL_LOG_EVENTS} events
              </span>
            </div>

            <div ref={logContainerRef} className="h-72 overflow-y-auto p-1">
              {logs.length === 0 && (
                <div className="flex h-full items-center justify-center">
                  <p className="font-mono text-xs text-[rgb(100,100,110)]">
                    {phase === "selecting"
                      ? "Supervisor analyzing brief..."
                      : "Awaiting sprint initialization..."}
                  </p>
                </div>
              )}
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-2 px-3 py-1.5 font-mono text-xs leading-relaxed"
                >
                  <span className="shrink-0 text-[rgb(160,160,170)]/40">
                    {log.timestamp}
                  </span>
                  <ChevronRight
                    className="mt-0.5 h-3 w-3 shrink-0 text-[rgb(160,160,170)]/30"
                    aria-hidden
                  />
                  <span className={cn("shrink-0", logLabelColors[log.type])}>
                    {log.agent}:
                  </span>
                  <span className={logMessageColors[log.type]}>{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
