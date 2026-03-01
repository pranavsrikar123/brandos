import { NextRequest } from "next/server";
import { callGroq } from "@/lib/groq";
import { decomposeWorkstreams, buildWorkstreamPlans, type WorkstreamPlan } from "@/lib/supervisor";

type LogType = "supervisor" | "copy" | "design" | "funnel" | "system";

function timestamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function inferLogType(agentName: string): LogType {
  const n = agentName.toLowerCase();
  if (n === "supervisor") return "supervisor";
  if (n.includes("copy") || n.includes("social") || n.includes("seo") || n.includes("deck")) return "copy";
  if (n.includes("design") || n.includes("video")) return "design";
  if (n.includes("funnel") || n.includes("strategy")) return "funnel";
  return "system";
}

let eventId = 0;

function makeLogEvent(agent: string, message: string, creditsUsed: number) {
  return {
    id: eventId++,
    agent,
    message,
    type: inferLogType(agent),
    timestamp: timestamp(),
    creditsUsed,
  };
}

export async function POST(req: NextRequest) {
  eventId = 0;

  const body = await req.json().catch(() => ({}));
  const brief = String((body as { brief?: string }).brief ?? "Project deliverables");
  let workstreams: WorkstreamPlan[] = (body as { workstreams?: WorkstreamPlan[] }).workstreams ?? [];

  if (workstreams.length === 0) {
    const raw = await decomposeWorkstreams(brief);
    workstreams = buildWorkstreamPlans(raw);
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      let totalCredits = 0;

      const scriptedLog = async (agent: string, message: string, delayMs = 350) => {
        send(makeLogEvent(agent, message, totalCredits));
        await delay(delayMs);
      };

      const groqLog = async (agent: string, prompt: string) => {
        const msg = await callGroq(prompt, { maxTokens: 80 }).catch(() => `[${agent} step complete]`);
        send(makeLogEvent(agent, msg, totalCredits));
        await delay(400);
      };

      // ── Preamble ────────────────────────────────────────────────────────────
      await scriptedLog("Supervisor", "Parsing brief. Extracting intent...");

      await groqLog(
        "Supervisor",
        `You are a project supervisor. In ONE sentence, state the goal, key deliverables, and audience for this project brief. Start with "Intent resolved —". Brief: "${brief.slice(0, 200)}"`
      );

      await scriptedLog(
        "Supervisor",
        `Decomposing into ${workstreams.length} workstreams. Mapping dependencies...`
      );

      const dag = workstreams.map((ws) => ws.name).join(" → ");
      await scriptedLog("Supervisor", `Workstream DAG: ${dag}`);

      // ── Per workstream ──────────────────────────────────────────────────────
      for (let i = 0; i < workstreams.length; i++) {
        const ws = workstreams[i];
        const agentName = ws.assignedAgent.name;

        await scriptedLog(
          "Supervisor",
          `Procuring agent for Workstream ${i + 1} (${ws.name}). Evaluating ${ws.candidateCount} candidates...`
        );

        const runnerUpStr = ws.runnerUp
          ? `. Runner-up: ${ws.runnerUp.name} (${ws.runnerUp.adjustedScore.toFixed(1)})`
          : "";
        await scriptedLog(
          "Supervisor",
          `Scored agents. ${agentName}: ${ws.adjustedScore.toFixed(1)} (success: ${ws.assignedAgent.successRate}, price: ${ws.assignedAgent.pricePerTask}, CPW: ${ws.criticalPathWeight}x)${runnerUpStr}.`
        );

        await scriptedLog(
          "Supervisor",
          `Selected ${agentName}. Allocating ${ws.creditsAllocated} credits. Dispatching...`
        );

        // Signal workstream is now active
        send({ workstreamUpdate: { id: ws.id, status: "active" } });

        // Agent does actual work
        const prevContext =
          i > 0
            ? ` Context from previous step (${workstreams[i - 1].name}): leverage outputs from ${workstreams[i - 1].assignedAgent.name}.`
            : "";
        await groqLog(
          agentName,
          `As ${agentName} (${ws.assignedAgent.role}), in one short sentence describe your key output for the "${ws.name}" workstream. Brief: "${brief.slice(0, 80)}..."${prevContext}`
        );

        await scriptedLog("Supervisor", `${agentName} output received. Running QA gate...`);

        // 5% simulated failure
        const failed = Math.random() < 0.05 && ws.runnerUp !== null;

        if (failed && ws.runnerUp) {
          const qaFail = Math.floor(Math.random() * 2) + 3;
          await scriptedLog(
            "Supervisor",
            `QA Score: ${qaFail}/10. Output failed coherence threshold. Triggering fallback...`
          );

          send({
            transaction: {
              id: ws.transactionId,
              agent: agentName,
              credits: ws.creditsAllocated,
              workstream: ws.name,
              status: "refunded",
            },
          });
          await scriptedLog(
            "Supervisor",
            `${ws.transactionId}: ${ws.creditsAllocated} credits → ${agentName}. Status: REFUNDED (failed QA).`
          );

          await scriptedLog(
            "Supervisor",
            `${agentName} failed coherence check. Falling back to ${ws.runnerUp.name} (Fit: ${ws.runnerUp.adjustedScore.toFixed(1)}). Retrying...`
          );

          send({ workstreamUpdate: { id: ws.id, status: "failed" } });
          await delay(200);
          send({ workstreamUpdate: { id: ws.id, status: "active" } });

          await groqLog(
            ws.runnerUp.name,
            `As ${ws.runnerUp.name}, in one short sentence describe your revised output for the "${ws.name}" workstream after the previous agent failed quality checks.`
          );

          const retryQa = Math.floor(Math.random() * 2) + 8;
          const retryTxn = `TXN-${String(Math.floor(Math.random() * 900) + 100).padStart(3, "0")}`;
          const retryCredits = ws.creditsAllocated;
          totalCredits += retryCredits;

          await scriptedLog(
            "Supervisor",
            `QA Score: ${retryQa}/10. Retry approved. Settling payment to ${ws.runnerUp.name}.`
          );
          send({
            transaction: {
              id: retryTxn,
              agent: ws.runnerUp.name,
              credits: retryCredits,
              workstream: ws.name,
              status: "settled",
            },
          });
          await scriptedLog(
            "Supervisor",
            `${retryTxn}: ${retryCredits} credits → ${ws.runnerUp.name}. Status: Settled.`
          );
        } else {
          const qa = Math.floor(Math.random() * 2) + 8;
          const qaComments = [
            "Strong output with clear brand alignment.",
            "High relevance and confidence.",
            "Meets quality threshold. Delivery approved.",
            "Output coherent with brief objectives.",
          ];
          const comment = qaComments[Math.floor(Math.random() * qaComments.length)];
          await scriptedLog(
            "Supervisor",
            `QA Score: ${qa}/10. "${comment}" Approving.`
          );

          totalCredits += ws.creditsAllocated;
          send({
            transaction: {
              id: ws.transactionId,
              agent: agentName,
              credits: ws.creditsAllocated,
              workstream: ws.name,
              status: "settled",
            },
          });
          await scriptedLog(
            "Supervisor",
            `${ws.transactionId}: ${ws.creditsAllocated} credits → ${agentName}. Status: Settled.`
          );
        }

        if (i < workstreams.length - 1) {
          await scriptedLog(
            "Supervisor",
            `Passing ${ws.name} context to downstream workstreams...`
          );
        }

        send({ workstreamUpdate: { id: ws.id, status: "complete" } });
        await delay(300);
      }

      await scriptedLog(
        "Supervisor",
        `All workstreams complete. Sprint success. ${totalCredits} credits spent across ${workstreams.length} agents.`
      );

      send({ done: true, totalCredits });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
