---
status: Accepted
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead"]
updated_at: "2026-07-01"
scope: "repo-wide"
---

# 0001 — Keep a monolithic Next.js app; defer backend extraction behind a stable seam

- **Status:** Accepted
- **Date:** 2026-07-01
- **Deciders:** Mykhailo Podaniev

## Context

`fleethist` currently runs as a single Next.js 14 (App Router) application: the UI
(`src/app/**/page.tsx`, components) and the backend (Route Handlers under `src/app/api/**`,
plus `src/middleware.ts`) live in one codebase and deploy together to Vercel as serverless
functions. There is no standalone Node service.

Domain logic already sits behind a seam in `src/lib/` (`lib/vehicles/queries.ts`,
`validation.ts`, `types.ts`; `lib/supabase/server.ts`), and the Route Handlers are thin HTTP
wrappers over it. The question raised: should the backend be extracted into a separate Node
service (Express/Nest/Fastify), now or later?

This ADR records the decision for the *current* stage and the conditions under which it should
be revisited — so a future extraction is a deliberate, triggered choice rather than an ad-hoc
rewrite.

## Decision drivers

- Present workload is CRUD over Vehicles and (soon) maintenance Events — well within what
  Next.js Route Handlers handle.
- One codebase and one deploy target keep operational cost and cognitive load low for a
  solo/small maintainer.
- The `lib/` seam already isolates business logic from Next.js specifics, so keeping the option
  open costs almost nothing today.
- No current requirement forces separation (no second client, no independent scaling need, no
  long-running/background work).

## Considered options

1. **Stay monolithic; keep the `lib/` seam clean (defer extraction).** Business logic stays in
   `src/lib/`, Route Handlers stay thin, the frontend reaches the backend only through `/api`
   (never Supabase directly). Extraction remains a future option, not a commitment.
2. **Extract the backend into a standalone Node service now.** Next.js becomes a pure frontend;
   a separate API service owns all business logic and DB access.
3. **Hybrid: keep CRUD in Next.js, add a separate Node service only for specific needs**
   (cron reminders, WebSockets, heavy background jobs like PDF export) when such a need appears.

## Decision outcome

**Chosen:** Option 1 — stay monolithic and protect the seam.

For the current scale, a separate backend adds real cost (a second deploy, CORS, moving from
cookie-based session auth to token/JWT auth, absolute API URLs + env wiring) while solving no
problem we have today. Because domain logic already lives in `src/lib/`, the cost of *keeping
the extraction option open* is only discipline, not architecture. When a concrete trigger
appears, **Option 3 (hybrid)** is the expected first step before any full Option 2 extraction.

### Discipline this decision commits us to

- All business logic stays in `src/lib/` — never inside React components.
- Route Handlers (`src/app/api/**`) stay thin: parse → call `lib/` → respond.
- The frontend talks to the backend only via `/api/**`, never directly to Supabase.

(These mirror the boundaries already stated in `CLAUDE.md`.)

## Revisit triggers

Reopen this decision (new ADR) when any of the following becomes true:

- A second client appears (e.g. a mobile app) that needs the API independently of the web UI.
- Backend and frontend need to scale or deploy on different cadences.
- Long-running or stateful work is required: scheduled maintenance reminders, WebSockets,
  heavy exports (PDF/CSV) that don't fit a request/response function.
- Vendor/runtime constraints (Vercel function limits, cold starts) start to bite.

## Consequences

**Positive**
- Lowest operational and cognitive overhead: one repo, one deploy, one auth model (cookies).
- No CORS, no cross-service auth plumbing to maintain.
- The `lib/` seam keeps a future extraction cheap — logic lifts out largely unchanged.

**Negative**
- Frontend and backend are coupled in one deploy; you cannot ship or scale them separately.
- Business logic runs on the Next.js/Vercel serverless runtime, with its limits (execution
  time, cold starts) — unsuitable for long-running work without the hybrid step.

**Neutral**
- The discipline above must actually be held; if logic leaks into components or the frontend
  starts calling Supabase directly, the seam erodes and this decision gets more expensive to
  reverse.

## Links

- Project overview & layer boundaries: [[../../CLAUDE.md]]
- Related ADR: [[../features/vehicles/adr/0001-use-route-handlers-for-vehicle-crud]]
