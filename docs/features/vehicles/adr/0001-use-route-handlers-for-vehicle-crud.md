---
status: Accepted
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead"]
updated_at: "2026-06-21"
feature_size: "S"
ticket: "vehicles"
---

# 0001 — Use Route Handlers under src/app/api for Vehicle CRUD

- **Status:** Accepted
- **Date:** 2026-06-21
- **Deciders:** Mykhailo Podaniev, Tech Lead

## Context

`vehicles` is the first feature to read and write Owner-scoped data, so it sets the precedent for where business logic and validation live. CLAUDE.md prescribes that API routes under `src/app/api/` hold all business logic (validation, DB queries) and that React components only render UI and call those routes. The existing `auth` feature, however, reads Supabase directly inside server components — a divergence that must be resolved deliberately for the first data-writing feature.

## Decision drivers

- Centralized, testable validation for the name/type/note rules and the recognized-type set (spec AC-02, AC-03, AC-09, AC-10).
- The CLAUDE.md convention: business logic in `src/app/api/`, components are UI-only.
- The data-isolation correctness NFR (spec §6) needs one auditable choke point where the Owner filter is applied to every read and write.
- Latency targets (≤300 ms create/edit/delete, ≤200 ms list — spec §6) are reachable with thin route handlers calling Supabase server-side.

## Considered options

1. **Route Handlers under `src/app/api/vehicles`** — `route.ts` (collection: list/create) + `[id]/route.ts` (edit/delete); all validation and Owner-scoped queries live here.
2. **Server Actions for mutations + direct read in the server component** — idiomatic Next 14, less boilerplate, but diverges from CLAUDE.md and scatters validation between actions and the page.
3. **Direct Supabase calls in server components** — no API layer; least code, but validation is spread across components and is the hardest to test in isolation.

## Decision outcome

**Chosen:** Option 1 — Route Handlers under `src/app/api/vehicles`. It honours the CLAUDE.md convention, gives a single testable place for validation and the Owner filter, and establishes a reusable server-logic pattern for the downstream `events` and reminder features.

## Consequences

**Positive**
- One auditable choke point for the Owner filter — supports the zero cross-Owner NFR and the integration test that closes auth AC-01.
- Validation logic is unit-testable without rendering React.
- Establishes a clear UI/logic boundary the next features inherit.

**Negative**
- More boilerplate than Server Actions (explicit fetch calls, request/response wiring).
- The list page must fetch from the API (or share a server-side query helper) rather than reading Supabase inline.

**Neutral**
- The existing `auth` server-component pattern is not retrofitted; this ADR governs `vehicles` and forward.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4, §5
- Related ADR: [[0002-enforce-owner-isolation-with-rls-and-explicit-filter]]
