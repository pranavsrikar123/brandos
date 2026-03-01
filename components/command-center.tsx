"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Play,
  Square,
  ChevronRight,
  ChevronDown,
  Coins,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import type { AgentWithScore } from "@/lib/registry";
import type { WorkstreamPlan } from "@/lib/supervisor";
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

interface Transaction {
  id: string;
  agent: string;
  credits: number;
  workstream: string;
  status: "pending" | "settled" | "refunded";
}

type WorkstreamStatus = WorkstreamPlan["status"];

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_BRIEF =
  "We are building a developer-first analytics platform. The brand should feel precise, technical, and trustworthy. Think Linear meets Stripe. We need a logo, a tagline, and a landing page wireframe. The tone is professional-minimalist. Target audience: technical founders and engineering leads at Series A startups.";

const SUGGESTED_PROMPTS = [
  "Launch my B2B SaaS brand",
  "Create a pitch deck for seed investors",
  "Build my personal brand for LinkedIn",
  "Rebrand an established startup",
];

const TONE_OPTIONS = ["Professional", "Playful", "Bold", "Minimal"];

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

function WorkstreamCard({
  ws,
  status,
  expanded,
  onToggle,
}: {
  ws: WorkstreamPlan;
  status: WorkstreamStatus;
  expanded: boolean;
  onToggle: () => void;
}) {
  const agentTypeColor =
    ws.assignedAgent.name.toLowerCase().includes("copy") ||
    ws.assignedAgent.name.toLowerCase().includes("deck") ||
    ws.assignedAgent.name.toLowerCase().includes("seo") ||
    ws.assignedAgent.name.toLowerCase().includes("social")
      ? "text-neon-indigo"
      : ws.assignedAgent.name.toLowerCase().includes("design") ||
        ws.assignedAgent.name.toLowerCase().includes("video")
      ? "text-neon-emerald"
      : "text-amber-400";

  return (
    <div
      className={cn(
        "flex-1 min-w-[180px] rounded-lg border bg-[rgb(22,22,24)] transition-all duration-300",
        status === "active"
          ? "border-neon-emerald/50 shadow-[0_0_12px_rgb(52,211,153,0.1)]"
          : status === "complete"
          ? "border-neon-emerald/25"
          : status === "failed"
          ? "border-red-500/40"
          : "border-[rgb(55,55,60)]"
      )}
    >
      <div className="p-4">
        {/* Status + name row */}
        <div className="flex items-center gap-2 mb-2">
          {status === "active" && (
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neon-emerald opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-neon-emerald" />
            </span>
          )}
          {status === "complete" && (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-neon-emerald" />
          )}
          {status === "failed" && (
            <span className="inline-flex h-2 w-2 rounded-full bg-red-500 shrink-0" />
          )}
          {status === "pending" && (
            <span className="inline-flex h-2 w-2 rounded-full bg-[rgb(80,80,90)] shrink-0" />
          )}
          <span className="text-sm font-semibold text-white truncate">{ws.name}</span>
        </div>

        {/* Agent + score */}
        <div className="flex items-center justify-between mb-1">
          <span className={cn("text-xs font-medium", agentTypeColor)}>
            {ws.assignedAgent.name}
          </span>
          <span className="font-mono text-[11px] text-[rgb(160,160,170)]">
            {ws.adjustedScore.toFixed(1)}
          </span>
        </div>

        <p className="text-[10px] text-[rgb(100,100,110)] mb-3 leading-relaxed line-clamp-2">
          {ws.description}
        </p>

        {/* Expand reasoning */}
        <button
          onClick={onToggle}
          className="flex items-center gap-1 text-[10px] text-[rgb(120,120,130)] hover:text-white transition-colors"
        >
          {expanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
          Selection Reasoning
        </button>
      </div>

      {expanded && (
        <div className="border-t border-[rgb(40,40,45)] px-4 py-3 font-mono text-[10px] leading-relaxed text-[rgb(130,130,140)]">
          <div className="space-y-0.5">
            <div>Workstream: <span className="text-white">{ws.name}</span></div>
            <div>├─ Candidates evaluated: <span className="text-white">{ws.candidateCount}</span></div>
            <div>├─ Critical path weight: <span className="text-white">{ws.criticalPathWeight}x</span>{ws.criticalPathWeight > 1 ? <span className="text-amber-400/70"> (has downstream deps)</span> : ""}</div>
            <div>├─ Winner: <span className={agentTypeColor}>{ws.assignedAgent.name}</span></div>
            <div>│  ├─ Success Rate: <span className="text-white">{(ws.assignedAgent.successRate * 100).toFixed(0)}%</span></div>
            <div>│  ├─ Price: <span className="text-white">{ws.assignedAgent.pricePerTask} credits</span></div>
            <div>│  ├─ Skills matched: <span className="text-white">{ws.requiredSkills.length}/{ws.requiredSkills.length}</span></div>
            <div>│  ├─ Base Fit: <span className="text-white">{ws.baseScore.toFixed(1)}</span></div>
            <div>│  └─ Risk-Adjusted Fit: <span className="text-neon-emerald">{ws.adjustedScore.toFixed(1)}</span></div>
            {ws.runnerUp && (
              <div>└─ Runner-up: <span className="text-white">{ws.runnerUp.name}</span> (Fit: {ws.runnerUp.adjustedScore.toFixed(1)})</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="flex-1 min-w-[180px] rounded-lg border border-[rgb(55,55,60)] bg-[rgb(22,22,24)] p-4 animate-pulse">
      <div className="h-3 w-24 rounded bg-[rgb(45,45,50)] mb-3" />
      <div className="h-2.5 w-16 rounded bg-[rgb(40,40,45)] mb-2" />
      <div className="h-2 w-32 rounded bg-[rgb(40,40,45)]" />
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface CommandCenterProps {
  onSprintStart?: () => void;
  onDeliverablesStart?: () => void;
  onDeliverables?: (data: DeliverablesData) => void;
  onViewDeliverables?: () => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function CommandCenter({
  onSprintStart,
  onDeliverablesStart,
  onDeliverables,
  onViewDeliverables,
}: CommandCenterProps) {
  const [brief, setBrief] = useState("");
  const [creditBudget, setCreditBudget] = useState(250);
  const [tone, setTone] = useState("Professional");
  const [audience, setAudience] = useState("");
  const [inspiration, setInspiration] = useState("");
  const [brandSoulOpen, setBrandSoulOpen] = useState(false);

  const [phase, setPhase] = useState<"idle" | "analyzing" | "executing" | "done">("idle");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [workstreams, setWorkstreams] = useState<WorkstreamPlan[]>([]);
  const [workstreamStatuses, setWorkstreamStatuses] = useState<Map<string, WorkstreamStatus>>(
    new Map()
  );
  const [logs, setLogs] = useState<LogEvent[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [creditsSpent, setCreditsSpent] = useState(0);

  const [expandedWs, setExpandedWs] = useState<string | null>(null);

  const logContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Session memory
  useEffect(() => {
    const saved = localStorage.getItem("brandos-brief");
    setBrief(saved ?? DEFAULT_BRIEF);
  }, []);

  // Auto-scroll log container only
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
        id: prev.length + 9000,
        agent: "System",
        message: msg,
        type: "system" as const,
        timestamp: new Date().toTimeString().slice(0, 8),
        creditsUsed: 0,
      },
    ]);
  }, []);

  const runSprint = useCallback(async () => {
    onSprintStart?.();
    setPhase("analyzing");
    setKeywords([]);
    setWorkstreams([]);
    setWorkstreamStatuses(new Map());
    setLogs([]);
    setTransactions([]);
    setCreditsSpent(0);
    abortRef.current = new AbortController();

    try {
      const briefPayload = brief + (audience ? ` Target audience: ${audience}.` : "") + (inspiration ? ` Inspiration: ${inspiration}.` : "") + ` Tone: ${tone}.`;

      const briefRes = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: briefPayload }),
        signal: abortRef.current.signal,
      });

      if (!briefRes.ok) {
        const err = await briefRes.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error || `Brief API error: ${briefRes.status}`);
      }

      const data = await briefRes.json();
      setKeywords(data.keywords || []);
      const wsList: WorkstreamPlan[] = data.workstreams || [];
      setWorkstreams(wsList);
      const initialStatuses = new Map<string, WorkstreamStatus>();
      wsList.forEach((ws: WorkstreamPlan) => initialStatuses.set(ws.id, "pending"));
      setWorkstreamStatuses(initialStatuses);

      setPhase("executing");

      const executeRes = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: briefPayload, workstreams: wsList }),
        signal: abortRef.current.signal,
      });

      if (!executeRes.ok) throw new Error(`Execute API error: ${executeRes.status}`);

      const reader = executeRes.body?.getReader();
      if (!reader) throw new Error("No response body");

      const dec = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";

        for (const part of parts) {
          const dataLine = part.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          try {
            const parsed = JSON.parse(dataLine.slice(6));

            if (parsed.done) {
              setCreditsSpent(parsed.totalCredits ?? 0);
              setPhase("done");
              addSystemLog("Sprint complete. Compiling deliverables...");
              onDeliverablesStart?.();
              try {
                const delivRes = await fetch("/api/deliverables", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ brief: briefPayload, keywords: data.keywords || [] }),
                });
                if (delivRes.ok) {
                  const delivData = (await delivRes.json()) as DeliverablesData;
                  onDeliverables?.(delivData);
                  addSystemLog("Deliverables ready.");
                }
              } catch {
                addSystemLog("Deliverables generation skipped.");
              }
              return;
            }

            if (parsed.workstreamUpdate) {
              const { id, status } = parsed.workstreamUpdate as { id: string; status: WorkstreamStatus };
              setWorkstreamStatuses((prev) => new Map([...prev, [id, status]]));
              continue;
            }

            if (parsed.transaction) {
              setTransactions((prev) => [...prev, parsed.transaction as Transaction]);
              continue;
            }

            // Regular log event
            setLogs((prev) => [...prev, parsed as LogEvent]);
            if ((parsed as LogEvent).creditsUsed != null) {
              setCreditsSpent((parsed as LogEvent).creditsUsed);
            }
          } catch {
            // ignore parse errors
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        addSystemLog("Execution stopped.");
      } else {
        addSystemLog(`Error: ${(err as Error).message}`);
      }
      setPhase("idle");
    }
  }, [brief, audience, inspiration, tone, addSystemLog, onSprintStart, onDeliverablesStart, onDeliverables]);

  const stopSprint = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const resetSprint = useCallback(() => {
    abortRef.current?.abort();
    setPhase("idle");
    setKeywords([]);
    setWorkstreams([]);
    setWorkstreamStatuses(new Map());
    setLogs([]);
    setTransactions([]);
    setCreditsSpent(0);
  }, []);

  const isRunning = phase === "analyzing" || phase === "executing";
  const commitPercent = Math.min((creditsSpent / creditBudget) * 100, 100);

  // ─── Render ──────────────────────────────────────────────────────────────────

  // Phase 1: Centered brief input
  if (phase === "idle") {
    return (
      <div className="mx-auto max-w-[700px] flex flex-col gap-6 py-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">
            What are you building?
          </h1>
          <p className="text-[rgb(130,130,140)]">
            Describe your vision. The Supervisor orchestrates the rest.
          </p>
        </div>

        {/* Main textarea */}
        <textarea
          value={brief}
          onChange={(e) => handleBriefChange(e.target.value)}
          rows={7}
          className="w-full resize-none rounded-xl border border-[rgb(55,55,60)] bg-[rgb(22,22,24)] p-4 text-sm leading-relaxed text-white placeholder:text-[rgb(80,80,90)] focus:border-neon-indigo/60 focus:outline-none focus:ring-1 focus:ring-neon-indigo/30 transition-colors"
          placeholder="Describe your product, brand vision, target audience, and desired deliverables..."
        />

        {/* Credit budget */}
        <div className="flex items-center gap-4">
          <label className="text-xs text-[rgb(130,130,140)] shrink-0 w-28">
            Credit Budget
          </label>
          <input
            type="range"
            min={100}
            max={500}
            step={25}
            value={creditBudget}
            onChange={(e) => setCreditBudget(Number(e.target.value))}
            className="flex-1 accent-[rgb(52,211,153)]"
          />
          <span className="font-mono text-sm text-white w-16 text-right">
            {creditBudget} cr
          </span>
        </div>

        {/* Brand Soul accordion */}
        <div className="rounded-xl border border-[rgb(45,45,50)] bg-[rgb(20,20,22)] overflow-hidden">
          <button
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-[rgb(130,130,140)] hover:text-white transition-colors"
            onClick={() => setBrandSoulOpen((o) => !o)}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" />
              Brand Soul
              <span className="text-xs text-[rgb(80,80,90)]">(optional)</span>
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                brandSoulOpen && "rotate-180"
              )}
            />
          </button>
          {brandSoulOpen && (
            <div className="px-4 pb-4 grid gap-3 border-t border-[rgb(40,40,45)] pt-3">
              <div className="flex items-center gap-3">
                <label className="text-xs text-[rgb(130,130,140)] w-28 shrink-0">Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="flex-1 rounded-md border border-[rgb(55,55,60)] bg-[rgb(28,28,30)] px-3 py-1.5 text-sm text-white focus:outline-none focus:border-neon-indigo/50"
                >
                  {TONE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-[rgb(130,130,140)] w-28 shrink-0">
                  Audience
                </label>
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g. B2B technical founders"
                  className="flex-1 rounded-md border border-[rgb(55,55,60)] bg-[rgb(28,28,30)] px-3 py-1.5 text-sm text-white placeholder:text-[rgb(70,70,80)] focus:outline-none focus:border-neon-indigo/50"
                />
              </div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-[rgb(130,130,140)] w-28 shrink-0">
                  Inspiration
                </label>
                <input
                  type="text"
                  value={inspiration}
                  onChange={(e) => setInspiration(e.target.value)}
                  placeholder="e.g. Linear, Stripe, Notion"
                  className="flex-1 rounded-md border border-[rgb(55,55,60)] bg-[rgb(28,28,30)] px-3 py-1.5 text-sm text-white placeholder:text-[rgb(70,70,80)] focus:outline-none focus:border-neon-indigo/50"
                />
              </div>
            </div>
          )}
        </div>

        {/* Suggested prompt chips */}
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => handleBriefChange(p)}
              className="rounded-full border border-[rgb(55,55,60)] bg-[rgb(25,25,27)] px-3 py-1.5 text-xs text-[rgb(160,160,170)] hover:border-neon-indigo/40 hover:text-white transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        <Button
          onClick={runSprint}
          disabled={!brief.trim()}
          className="w-full gap-2 bg-neon-emerald text-[rgb(15,15,17)] font-semibold hover:bg-neon-emerald/90 h-11 text-sm"
        >
          <Play className="h-4 w-4" />
          Run Sprint
        </Button>
      </div>
    );
  }

  // Phases 2-4: Execution view (full width, single column)
  return (
    <div className="flex flex-col gap-5">
      {/* Compressed brief header */}
      <div className="flex items-start gap-4 rounded-xl border border-[rgb(45,45,50)] bg-[rgb(22,22,24)] px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-[rgb(100,100,110)] mb-0.5">
            Brief
          </p>
          <p className="text-sm text-[rgb(180,180,190)] truncate">{brief}</p>
          {keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {keywords.map((kw, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="border-neon-emerald/25 text-neon-emerald text-[10px] py-0"
                >
                  {kw}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isRunning ? (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-[rgb(55,55,60)] text-[rgb(160,160,170)] hover:text-white h-8 text-xs"
              onClick={stopSprint}
            >
              <Square className="h-3 w-3" />
              Stop
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-[rgb(55,55,60)] text-[rgb(160,160,170)] hover:text-white h-8 text-xs"
              onClick={resetSprint}
            >
              <RotateCcw className="h-3 w-3" />
              New Sprint
            </Button>
          )}
        </div>
      </div>

      {/* Resource allocation bar */}
      <div className="flex items-center gap-4 px-1">
        <Coins className="h-3.5 w-3.5 text-[rgb(130,130,140)] shrink-0" />
        <div className="flex-1 h-1.5 rounded-full bg-[rgb(40,40,45)] overflow-hidden">
          <div
            className="h-full rounded-full bg-neon-emerald transition-all duration-700 ease-out"
            style={{ width: `${commitPercent}%` }}
          />
        </div>
        <span className="font-mono text-xs text-[rgb(160,160,170)] shrink-0 w-32 text-right">
          {creditsSpent} / {creditBudget} credits
        </span>
      </div>

      {/* Workstream decomposition panel */}
      <div className="rounded-xl border border-[rgb(45,45,50)] bg-[rgb(18,18,20)] p-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-[rgb(130,130,140)]">
            Task Decomposition
          </span>
          <span className="text-[10px] text-[rgb(80,80,90)]">— Supervisor intelligence</span>
        </div>

        {phase === "analyzing" ? (
          <div className="flex gap-3 items-center">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 flex-1">
                <SkeletonCard />
                {i < 2 && <ArrowRight className="h-4 w-4 text-[rgb(55,55,60)] shrink-0" />}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-0 items-start">
            {workstreams.map((ws, i) => (
              <div key={ws.id} className="flex items-start gap-0 flex-1 min-w-0">
                <WorkstreamCard
                  ws={ws}
                  status={workstreamStatuses.get(ws.id) ?? "pending"}
                  expanded={expandedWs === ws.id}
                  onToggle={() => setExpandedWs(expandedWs === ws.id ? null : ws.id)}
                />
                {i < workstreams.length - 1 && (
                  <div className="flex items-center px-2 pt-5 shrink-0">
                    <ArrowRight
                      className={cn(
                        "h-4 w-4 transition-colors duration-300",
                        workstreamStatuses.get(ws.id) === "complete"
                          ? "text-neon-emerald"
                          : "text-[rgb(55,55,60)]"
                      )}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Execution log */}
      {(phase === "executing" || phase === "done") && (
        <div className="rounded-xl border border-[rgb(45,45,50)] bg-[rgb(18,18,20)]">
          <div className="flex items-center justify-between border-b border-[rgb(40,40,45)] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                {isRunning ? (
                  <>
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neon-emerald opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-neon-emerald" />
                  </>
                ) : (
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-neon-emerald/50" />
                )}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-[rgb(130,130,140)]">
                Execution Log
              </span>
            </div>
            <span className="font-mono text-[10px] text-[rgb(100,100,110)]">
              {logs.length} events
            </span>
          </div>

          <div ref={logContainerRef} className="h-80 overflow-y-auto p-1">
            {logs.length === 0 && (
              <div className="flex h-full items-center justify-center">
                <p className="font-mono text-xs text-[rgb(80,80,90)]">
                  Supervisor initializing...
                </p>
              </div>
            )}
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-2 px-3 py-1.5 font-mono text-xs leading-relaxed"
              >
                <span className="shrink-0 text-[rgb(160,160,170)]/30">{log.timestamp}</span>
                <ChevronRight
                  className="mt-0.5 h-3 w-3 shrink-0 text-[rgb(160,160,170)]/20"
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
      )}

      {/* Transaction ledger */}
      {transactions.length > 0 && (
        <div className="rounded-xl border border-[rgb(45,45,50)] bg-[rgb(18,18,20)] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[rgb(130,130,140)] mb-3">
            Transaction Ledger
          </p>
          <div className="space-y-1.5">
            {transactions.map((txn, i) => (
              <div
                key={i}
                className="flex items-center gap-3 font-mono text-[11px] text-[rgb(130,130,140)]"
              >
                <span className="text-[rgb(80,80,90)] w-16 shrink-0">{txn.id}</span>
                <span className="flex-1 text-white truncate">{txn.agent}</span>
                <span className="w-20 text-right">{txn.credits} cr</span>
                <span className="w-28 truncate text-[rgb(100,100,110)]">{txn.workstream}</span>
                <span
                  className={cn(
                    "w-20 text-right shrink-0",
                    txn.status === "settled"
                      ? "text-neon-emerald"
                      : txn.status === "refunded"
                      ? "text-red-400"
                      : "text-amber-400"
                  )}
                >
                  {txn.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Completion banner */}
      {phase === "done" && (
        <div className="rounded-xl border border-neon-emerald/30 bg-neon-emerald/5 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-neon-emerald" />
            <div>
              <p className="text-sm font-semibold text-white">Sprint Complete</p>
              <p className="text-xs text-[rgb(130,130,140)]">
                3 deliverables ready — logo, taglines, wireframe
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="gap-1.5 bg-neon-emerald text-[rgb(15,15,17)] font-semibold hover:bg-neon-emerald/90 h-8 text-xs shrink-0"
            onClick={onViewDeliverables}
          >
            View Deliverables
            <ExternalLink className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  );
}
