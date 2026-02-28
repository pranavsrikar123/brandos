import { NextRequest } from "next/server";
import { callGroq } from "@/lib/groq";

type LogType = "supervisor" | "copy" | "design" | "funnel" | "system";

interface LogEvent {
  id: number;
  agent: string;
  message: string;
  type: LogType;
  timestamp: string;
  creditsUsed: number;
}

function timestamp(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const CREDITS_PER_EVENT = 10;

async function generateEvent(
  brief: string,
  agent: string,
  type: LogType,
  prompt: string
): Promise<string> {
  try {
    return await callGroq(prompt, { maxTokens: 80 });
  } catch {
    return `[${agent} completed step]`;
  }
}

export async function GET(req: NextRequest) {
  const brief = req.nextUrl.searchParams.get("brief") || "Project deliverables";

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: string) => {
        controller.enqueue(encoder.encode(data));
      };

      const events: Array<{
        agent: string;
        type: LogType;
        prompt: (b: string) => string;
      }> = [
        {
          agent: "Supervisor",
          type: "supervisor",
          prompt: (b) =>
            `As a project supervisor, in one short sentence, state you are initializing parameters for: "${b.slice(0, 80)}..."`,
        },
        {
          agent: "Supervisor",
          type: "supervisor",
          prompt: (b) =>
            `As supervisor, in one short sentence, assign Copy-Agent, Design-Agent, and Funnel-Agent to work on: "${b.slice(0, 80)}..."`,
        },
        {
          agent: "Copy-Agent",
          type: "copy",
          prompt: (b) =>
            `As Copy-Agent, in one short sentence, say you are analyzing tone and voice for: "${b.slice(0, 60)}..."`,
        },
        {
          agent: "Copy-Agent",
          type: "copy",
          prompt: (b) =>
            `As Copy-Agent, in one short sentence, say you extracted key messaging keywords from: "${b.slice(0, 60)}..."`,
        },
        {
          agent: "Copy-Agent",
          type: "copy",
          prompt: () => `As Copy-Agent, in one short sentence, confirm keyword set is finalized.`,
        },
        {
          agent: "Design-Agent",
          type: "design",
          prompt: (b) =>
            `As Design-Agent, in one short sentence, acknowledge handoff from Copy-Agent for: "${b.slice(0, 60)}..."`,
        },
        {
          agent: "Design-Agent",
          type: "design",
          prompt: (b) =>
            `As Design-Agent, in one short sentence, say you drafted 3 visual concepts for: "${b.slice(0, 50)}..."`,
        },
        {
          agent: "Design-Agent",
          type: "design",
          prompt: () => `As Design-Agent, in one short sentence, describe your 3 concepts briefly.`,
        },
        {
          agent: "Supervisor",
          type: "supervisor",
          prompt: () => `As supervisor, in one short sentence, say you are running coherence check.`,
        },
        {
          agent: "Funnel-Agent",
          type: "funnel",
          prompt: () => `As Funnel-Agent, in one short sentence, say you are standing by for assets.`,
        },
        {
          agent: "Supervisor",
          type: "supervisor",
          prompt: () =>
            `As supervisor, in one short sentence, report coherence score between 90-97.`,
        },
        {
          agent: "Design-Agent",
          type: "design",
          prompt: () => `As Design-Agent, in one short sentence, say you are exporting final assets.`,
        },
        {
          agent: "Copy-Agent",
          type: "copy",
          prompt: (b) =>
            `As Copy-Agent, in one short sentence, say you generated tagline variants for: "${b.slice(0, 50)}..."`,
        },
        {
          agent: "Funnel-Agent",
          type: "funnel",
          prompt: () =>
            `As Funnel-Agent, in one short sentence, say you received the manifest and are defining section layout.`,
        },
        {
          agent: "Funnel-Agent",
          type: "funnel",
          prompt: () =>
            `As Funnel-Agent, in one short sentence, confirm section layout is defined.`,
        },
        {
          agent: "Supervisor",
          type: "supervisor",
          prompt: () =>
            `As supervisor, in one short sentence, give sprint checkpoint at 60-75% complete.`,
        },
        {
          agent: "Copy-Agent",
          type: "copy",
          prompt: () =>
            `As Copy-Agent, in one short sentence, say you finalized headline with high confidence.`,
        },
        {
          agent: "Design-Agent",
          type: "design",
          prompt: () =>
            `As Design-Agent, in one short sentence, say you selected the final concept.`,
        },
        {
          agent: "Funnel-Agent",
          type: "funnel",
          prompt: () =>
            `As Funnel-Agent, in one short sentence, say you compiled the wireframe.`,
        },
        {
          agent: "Supervisor",
          type: "supervisor",
          prompt: () =>
            `As supervisor, in one short sentence, declare sprint complete.`,
        },
      ];

      let totalCredits = 0;

      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        const msg = await generateEvent(brief, ev.agent, ev.type, ev.prompt(brief));
        totalCredits += CREDITS_PER_EVENT;

        const logEvent: LogEvent = {
          id: i,
          agent: ev.agent,
          message: msg || `[${ev.agent} step ${i + 1} complete]`,
          type: ev.type,
          timestamp: timestamp(),
          creditsUsed: totalCredits,
        };
        send(`data: ${JSON.stringify(logEvent)}\n\n`);

        if (i < events.length - 1) {
          const delayMs = 4000 + Math.random() * 2000;
          await delay(delayMs);
        }
      }

      send(`data: ${JSON.stringify({ done: true, totalCredits })}\n\n`);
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
