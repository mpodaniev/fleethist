---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-06-21"
feature_size: "S"
target_surfaces: [web-frontend]  # single fullstack Next.js surface — server-side Route Handlers + server-rendered pages live in one deployment unit
---

# Software Architecture Document — vehicles

<!-- 12 Arc42 sections. C4 Context (L1) inline in §3, C4 Container (L2) inline in §5. -->
<!-- Numbers in §10 come VERBATIM from spec.md §6 NFR. -->

## 1. Introduction and goals

**Intent.** `vehicles` gives an Owner their first place to register and manage personal transport — create, list, edit, and delete a Vehicle (name + recognized type + optional note) — with every operation hard-scoped to the calling Owner. It is the first feature in `fleethist` to read and write Owner-scoped data and is the foundation the later `events` and reminder features build on.

**Top-3 quality goals (1-liners; full scenarios in §10):**

1. **Data isolation** — zero cross-Owner reads or writes; one Owner can never reach another's Vehicle.
2. **Read/write latency** — list and mutation operations stay within the spec §6 p95 budgets.
3. **Availability** — the feature stays up ≥ 99.5% excluding upstream (auth / data provider) outages.

**Stakeholders.**

| Role | Interest | Sign-off owner? |
|---|---|---|
| Owner | Registers and manages their fleet of Vehicles | No |
| Visitor | Has no access — establishes the negative boundary | No |
| Tech Lead | SAD approval | Yes |
| Security Lead | Data-isolation boundary review (first Owner-scoped data feature) | Yes |

<!-- Decision overrides (¶4) — none. -->

## 2. Constraints

**Technical.**
- TypeScript 5.8, React 18.3.
- Next.js 14.2 (App Router), Mantine v7.17 for UI.
- PostgreSQL via Supabase; `@supabase/ssr` 0.6 for server/client auth-aware clients.
- Existing route-group layout: `(auth)` and `(protected)`; Owner resolved server-side via `supabase.auth.getUser()`; page-level protection enforced in `src/middleware.ts`.

**Organisational.**
- Effort budget: small feature (size S), single developer.
- No hard external deadline; top item on the roadmap Next horizon.

**Conventions.**
- Project convention file: `CLAUDE.md` — API routes under `src/app/api/` hold business logic and DB queries; React components are UI-only and call those routes (codified in [[adr/0001-use-route-handlers-for-vehicle-crud]]).
- Tests under `src/__tests__/` with Jest + Testing Library (mirrors the `auth` feature layout).
- The recognized Vehicle type set is validated in application logic (extensible without a migration).

**Regulatory / external.**
- Vehicle records are classified Confidential (tied to a real Owner identity) — security review required (spec §6.1).
- No external compliance regime beyond the data-isolation guarantee enforced by [[adr/0002-enforce-owner-isolation-with-rls-and-explicit-filter]].

## 3. Context and scope

The system lets an authenticated Owner manage a private fleet of Vehicles inside `fleethist`. All Vehicle operations require an active Owner session and are scoped to that Owner; a Visitor has no access. The trust boundary is the Next.js server: the browser is untrusted, and the Owner identity is resolved server-side from the Supabase session on every request — never taken from client input.

<!-- brownfield: Next.js 14 App Router with (auth)/(protected) route groups; Supabase server/client via @supabase/ssr; Owner resolved via supabase.auth.getUser(); middleware guards /vehicles; Mantine v7 UI; Jest tests in src/__tests__/. No src/app/api/ and no SQL migrations exist yet. -->

**External systems (in / out):**

| Actor or system | Type | Interaction |
|---|---|---|
| Owner | Person | Creates, views, edits, deletes their Vehicles via the browser |
| Supabase Auth | System (external) | Provides the Owner session/identity (`auth.uid()`) |
| Supabase Postgres | System (external) | Stores Vehicle rows; enforces RLS on every query |

**C4 Context (L1):**

```mermaid
C4Context
    title vehicles — System Context

    Person(owner, "Owner", "Manages their private fleet of Vehicles")
    System(fleethist, "fleethist", "Next.js app for vehicle maintenance history")
    System_Ext(auth, "Supabase Auth", "Owner session and identity")
    System_Ext(db, "Supabase Postgres", "Vehicle storage with Row Level Security")

    Rel(owner, fleethist, "Manages vehicles", "HTTPS")
    Rel(fleethist, auth, "Resolves Owner identity", "HTTPS")
    Rel(fleethist, db, "Reads/writes Owner-scoped vehicles", "Postgres/SQL")
```

## 4. Solution strategy

**Top strategic choices (the seeds for ADRs):**

1. **Single fullstack web surface** — the feature ships as one Next.js App Router deployment unit: server-rendered protected pages plus server-side Route Handlers, no separate backend or client app. `target_surfaces: [web-frontend]`. The UI follows the existing server-rendered (SSR) pattern of the `auth` feature — server components for reads, Mantine forms posting to Route Handlers for mutations. Single surface, follows the repo → inline note, no ADR.
2. **Business logic in Route Handlers under `src/app/api/vehicles`** — all CRUD, validation, and Owner-scoped queries live in `route.ts` / `[id]/route.ts`, per the CLAUDE.md convention. → [[adr/0001-use-route-handlers-for-vehicle-crud]].
3. **Owner isolation by RLS + explicit filter (defense in depth)** — Postgres RLS keyed to `auth.uid()` is the authoritative guarantee; route handlers additionally scope every query to the Owner. → [[adr/0002-enforce-owner-isolation-with-rls-and-explicit-filter]].

Each tactical decision in later sections traces to one of these seeds.

## 5. Building block view

A thin layered structure within the single Next.js app: server-rendered pages (UI) → Route Handlers (validation + business logic) → Supabase server client (data access) → Postgres. Validation, the recognized-type check, and the Owner filter all concentrate in the Route Handler layer; RLS at the database is the backstop.

**Internal decomposition:**

```
src/app/
├── (protected)/vehicles/
│   ├── page.tsx              # server component — lists the Owner's vehicles, empty state
│   └── components/           # Mantine UI: vehicle form, list item, delete confirm
└── api/vehicles/
    ├── route.ts              # GET (list), POST (create) — validation + Owner-scoped query
    └── [id]/route.ts         # PATCH (edit), DELETE (delete) — ownership-checked
src/lib/
├── supabase/server.ts        # existing Owner-aware server client
└── vehicles/
    ├── validation.ts         # name/note bounds, recognized-type normalization & check
    └── types.ts              # RECOGNIZED_VEHICLE_TYPES, Vehicle DTO
```

**C4 Container (L2):**

```mermaid
C4Container
    title vehicles — Containers

    Person(owner, "Owner")

    Container_Boundary(fleethist, "fleethist") {
        Container(web, "Vehicles pages", "Next.js server components + Mantine", "Renders the list, forms, empty/confirm states")
        Container(api, "Vehicles API", "Next.js Route Handlers", "Validates input, scopes queries to the Owner")
    }

    System_Ext(auth, "Supabase Auth", "Owner session/identity")
    ContainerDb(db, "Postgres (Supabase)", "PostgreSQL + RLS", "vehicles table, RLS user_id = auth.uid()")

    Rel(owner, web, "Manages vehicles", "HTTPS")
    Rel(web, api, "CRUD requests", "fetch/JSON")
    Rel(api, auth, "Resolves Owner", "HTTPS")
    Rel(api, db, "Owner-scoped reads/writes", "Postgres/SQL")
```

## 6. Runtime view

**Critical flow 1: Add a Vehicle (happy path — AC-01)**

```mermaid
sequenceDiagram
    actor Owner
    participant Web as Vehicles pages
    participant API as Vehicles API
    participant Auth as Supabase Auth
    participant Store as Postgres (RLS)
    Owner->>Web: Submits name + type (+ optional note)
    Web->>API: Create vehicle
    API->>Auth: Resolve Owner identity
    Auth-->>API: Owner id
    API->>API: Trim name, normalize + validate type
    API->>Store: Insert vehicle scoped to Owner
    Store-->>API: Inserted row (RLS allows)
    API-->>Web: Created vehicle
    Web-->>Owner: Vehicle appears in the list
```

**Critical flow 2: Cross-Owner access denied (AC-08)**

```mermaid
sequenceDiagram
    actor Owner as Owner B
    participant API as Vehicles API
    participant Auth as Supabase Auth
    participant Store as Postgres (RLS)
    Owner->>API: Edit/delete vehicle owned by Owner A
    API->>Auth: Resolve Owner identity
    Auth-->>API: Owner B id
    API->>Store: Query vehicle scoped to Owner B
    Store-->>API: Empty (RLS + filter exclude Owner A's row)
    API-->>Owner: Not found — indistinguishable from non-existent
```

## 7. Deployment view

<!-- N/A: reuses the existing Vercel deployment of the Next.js app — no new infra. The vehicles pages and Route Handlers ship in the same deployment unit as auth; Supabase Postgres and Auth are existing managed dependencies. -->

**Monitoring:**
- Server-side request logs for create/edit/delete and list latency (the §6 NFR measurement source).
- Alert on any cross-Owner data-exposure incident (KPI target: 0).

**Scaling thresholds:**
- A single `vehicles` table is comfortable well beyond the personal-fleet scale of this app; no partitioning planned.

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Authentication | Owner session resolved server-side via `supabase.auth.getUser()`; `/vehicles` guarded in middleware | `src/middleware.ts`, `src/lib/supabase/server.ts` (auth feature) |
| Authorization / isolation | RLS (`user_id = auth.uid()`) + explicit Owner filter in every query | [[adr/0002-enforce-owner-isolation-with-rls-and-explicit-filter]] |
| Input validation | Name trimmed + non-empty (≤100 chars default); note ≤2000 chars default; type normalized (trim+lowercase) then checked against the recognized set | `src/lib/vehicles/validation.ts`, spec AC-02/03/09/10 |
| Error handling | Validation failures return a clear message naming the rule (e.g. recognized types); cross-Owner access returns not-found | Route Handlers (`src/app/api/vehicles/`) |
| Vehicle type set | `car`, `motorcycle`, `bicycle`, `scooter`, `atv`, `boat`, `other` validated in app logic (extensible, no migration) | CONTEXT.md glossary, `src/lib/vehicles/types.ts` |
| Cascade on delete | Deleting a Vehicle removes its `events` (DB-level `ON DELETE CASCADE`) | data-model stage, spec AC-06 |
| Logging / observability | Server-side request logs for latency + isolation auditing | §7 |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Use Route Handlers under src/app/api for Vehicle CRUD | Accepted | §4, §5 |
| 0002 | Enforce Owner isolation with Postgres RLS plus an explicit query filter | Accepted | §4, §8 |

ADR files live under `docs/features/vehicles/adr/NNNN-<title>.md`.

## 10. Quality requirements

**QG-1. Data isolation**
- **When:** one Owner attempts to read, edit, or delete a Vehicle belonging to another Owner (including via a guessed identifier).
- **Then:** the operation is denied and the response is indistinguishable from one for a non-existent Vehicle; data isolation correctness is 100% — zero cross-Owner reads/writes.
- **How verify:** integration test asserting an Owner cannot read or mutate another Owner's Vehicle (closes auth AC-01); RLS policy present on the table.

**QG-2. Read/write latency**
- **When:** an Owner creates, edits, or deletes a Vehicle, or loads their vehicles list.
- **Then:** create/edit/delete p95 ≤ 300 ms; list p95 ≤ 200 ms (server-side, excluding client network roundtrip).
- **How verify:** server-side request-log percentiles for the respective operations.

**QG-3. Availability**
- **When:** the feature is in normal operation, excluding upstream auth / data provider outages.
- **Then:** availability ≥ 99.5% over the monthly uptime window.
- **How verify:** monthly uptime monitoring excluding upstream outages.

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| RLS policy and explicit application filter can drift if only one is updated on a schema change | Medium | Both reviewed together in PR; integration test covers the isolation boundary | Mykhailo Podaniev |
| Existing `auth` server-component pattern diverges from the new Route-Handler convention | Low | ADR-0001 governs vehicles forward; auth not retrofitted now | Mykhailo Podaniev |
| Spam-create of many Vehicles per Owner | Low | Soft per-Owner create rate limit (value confirmed before sdd:tasks, spec §8) | Mykhailo Podaniev |

**Accepted debt (acceptable in v1, plan to fix later):**
- No hard cap on Vehicle count per Owner; only a soft create rate limit (spec §8 default) — revisit if abuse appears.
- CLAUDE.md data model (3 types, no `notes`) is superseded by this feature's 7-type set + optional note — CLAUDE.md to be updated in the data-model stage (spec §8).

## 12. Glossary

| Term | Meaning |
|---|---|
| Owner | An authenticated person who owns a fully isolated space of Vehicles (canonical: CONTEXT.md) |
| Visitor | A non-authenticated person with no access to any Owner's data (canonical: CONTEXT.md) |
| Vehicle | A transport unit an Owner tracks; belongs to exactly one Owner; has a name, type, optional note |
| Vehicle type | A recognized, extensible lowercase code: `car`, `motorcycle`, `bicycle`, `scooter`, `atv`, `boat`, `other` |
| Data isolation | The invariant that every Vehicle read/write is scoped to the calling Owner; zero cross-Owner access |
| RLS | Postgres Row Level Security — database-level policy filtering rows to `user_id = auth.uid()` |
