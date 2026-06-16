# BrandOS

BrandOS is an agentic marketplace prototype for creative and growth teams. A user submits a project brief, the system interprets the request, selects relevant specialist agents, and streams a coordinated execution flow.

The project is framed as a product/deployment experiment: how can an AI workflow feel concrete, inspectable, and useful to a non-technical team trying to move from brief to deliverables?

## What it demonstrates

- Product thinking around agent marketplaces and multi-agent workflows
- A command center for turning ambiguous briefs into structured execution
- Agent selection logic based on project context and keywords
- Streaming execution updates through server-sent events
- A deployable Next.js product surface with API routes and typed components

## Core features

- **Command Center** - submit a brief and run an AI-assisted sprint
- **Marketplace** - browse specialist agents for copy, design, strategy, social, deck, SEO, video, and funnel work
- **Deliverables Gallery** - view generated or placeholder outputs from the workflow
- **Brand Soul Settings** - configure voice and values that influence agent alignment

## Tech stack

- Next.js 15 App Router
- TypeScript
- Tailwind CSS
- Groq API
- Lucide React

## Run locally

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Add a Groq API key to `.env.local`, then open `http://localhost:3000`.

## API routes

- `GET /api/health` - checks service and API key status
- `POST /api/brief` - analyzes a brief and selects agents
- `GET /api/execute?brief=...` - streams execution events

## Product note

This is a prototype, not a production marketplace. The goal is to demonstrate how a field/deployment engineer might take a fuzzy business workflow, build a usable interface, wire the AI layer, and expose the system through a clear demo path.
