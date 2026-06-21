---
status: Accepted
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-06-21"
feature_size: "S"
ticket: "vehicles"
---

# 0002 — Enforce Owner isolation with Postgres RLS plus an explicit query filter

- **Status:** Accepted
- **Date:** 2026-06-21
- **Deciders:** Mykhailo Podaniev, Tech Lead, Security Lead

## Context

`vehicles` realizes the data-isolation boundary deferred from `auth` (its AC-01): an Owner must see and mutate only their own Vehicles, and a cross-Owner access attempt must be indistinguishable from a non-existent record (spec AC-08, §6.1). This is the first Owner-scoped data query in the system, so the enforcement mechanism chosen here is the security spine every later data feature inherits.

## Decision drivers

- Data-isolation correctness NFR: 100% — zero cross-Owner reads/writes (spec §6).
- Abuse case: cross-Owner access via a guessed Vehicle identifier must be denied without confirming existence (spec §6.1, AC-08).
- Security review is required for this feature (spec §6.1) — defense in depth is expected.
- Supabase already ships Postgres Row Level Security keyed to `auth.uid()` — no new infrastructure.

## Considered options

1. **RLS policies + explicit application filter (defense in depth)** — Postgres RLS (`user_id = auth.uid()`) is the authoritative guarantee; the route handlers additionally scope every query to the calling Owner.
2. **RLS only** — rely on Supabase RLS with the user's JWT; queries auto-filter at the database.
3. **Application filter only** — explicit `.eq('user_id', user.id)` on every query, no RLS; one forgotten filter leaks data.

## Decision outcome

**Chosen:** Option 1 — RLS plus an explicit filter. RLS guarantees isolation at the database even if an application query forgets its filter, while the explicit filter keeps the intent visible in code and lets queries fail closed (empty result, never a leak). Given the required security review and the zero-incident KPI, the redundant guarantee is warranted.

## Consequences

**Positive**
- A forgotten application filter cannot leak data — the database refuses the row.
- Cross-Owner reads return empty, satisfying the "indistinguishable from non-existent" requirement (AC-08).
- Reuses Supabase's built-in RLS — no new infrastructure or library.

**Negative**
- RLS policies are an extra artifact to write, migrate, and keep in sync with the schema.
- Two enforcement points can drift if only one is updated when the schema changes.

**Neutral**
- The `events` table will need its own RLS policy (via its `vehicle_id` → owner chain) when that feature ships; this ADR sets the pattern.

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4, §8
- Related ADR: [[0001-use-route-handlers-for-vehicle-crud]]
