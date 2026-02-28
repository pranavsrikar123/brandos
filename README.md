# Nexus V — Agentic Marketplace

AI agents collaborate on your creative projects. Enter a project brief, and the system selects the best-fit agents and streams their War Room execution in real time.

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Copy `.env.local.example` to `.env.local` and add your Groq API key:

   ```bash
   cp .env.local.example .env.local
   ```

   Get a free key at [console.groq.com](https://console.groq.com).

3. **Run the dev server**

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000)

## Features

- **Command Center** — Enter a project brief, run a sprint. The system extracts keywords, selects 3 best-fit agents, and streams the execution log via SSE.
- **Marketplace** — Browse 8 specialized agents (Copy, Design, Funnel, Strategy, Social, Deck, SEO, Video).
- **Deliverables** — Gallery of outputs (placeholder; real deliverables would come from a future backend).
- **Brand Soul** — Configure brand voice and values for agent alignment.

## API Routes

- `GET /api/health` — Health check, reports Groq config status
- `POST /api/brief` — Analyze brief, extract keywords, select agents
- `GET /api/execute?brief=...` — SSE stream of War Room execution

## Stack

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Groq API (llama-3.3-70b-versatile)
- Lucide React icons
