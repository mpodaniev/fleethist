---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-06-21"
feature_size: "S"
---

# Data model — vehicles

This feature creates a single aggregate root, `vehicles`, owned by an authenticated Owner (`auth.users`). Conventions are derived from CLAUDE.md's data model (uuid PK via `gen_random_uuid()`, `text` columns, `REFERENCES auth.users`, `ON DELETE CASCADE`) and ADR-0002 (Postgres RLS + explicit filter). The `events` table is **out of scope** (separate `events` feature) — it will reference `vehicles(id) ON DELETE CASCADE` when built, which is what realizes spec AC-06.

**Deliberate extensions over CLAUDE.md's schema (spec §8, defaults accepted):**
- `notes text` added (optional, ≤2000 chars app-enforced) — CLAUDE.md had none.
- `type` set widened from 3 (`bike`/`car`/`other`) to 7 (`car`/`motorcycle`/`bicycle`/`scooter`/`atv`/`boat`/`other`), validated **in application logic** (stays `text`, no DB enum/CHECK — extensible without a migration, per spec §1 + CONTEXT glossary).
- `created_at timestamptz` added — required to satisfy the "most recently added first" list sort (spec §8); `gen_random_uuid()` is random (v4), so it cannot order by recency.

## ER diagram

```mermaid
erDiagram
    auth_users ||--o{ vehicles : owns
    vehicles {
        uuid id PK
        uuid user_id FK
        text name
        text type
        text notes
        timestamptz created_at
    }
```

## Entities

### `vehicles`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | uuid | PK, DEFAULT `gen_random_uuid()` | matches CLAUDE.md PK convention |
| `user_id` | uuid | NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE | the owning Owner; indexed below |
| `name` | text | NOT NULL | app-enforced: trimmed, non-empty, ≤100 chars (AC-01/02/09) — no DB CHECK, matching the repo's plain-`text` convention |
| `type` | text | NOT NULL | app-enforced: normalized (trim+lowercase) then checked against the recognized set (AC-03/10); no DB enum — extensible |
| `notes` | text | NULL | optional; app-enforced ≤2000 chars |
| `created_at` | timestamptz | NOT NULL, DEFAULT `now()` | drives the recency sort of the list |

**Aggregate root:** root (owns its future `events` children via the `events.vehicle_id` FK).
**Access patterns:** list an Owner's vehicles, most-recently-added first (AC-04) → index `idx_vehicles_user_created`. Every read/write is filtered by `user_id` (the explicit filter of ADR-0002) and enforced by RLS.
**Constraints:** FK → `auth.users(id)` ON DELETE CASCADE; no UNIQUE (name uniqueness is explicitly a non-goal, spec §3). Row Level Security enabled — see below.

**Row Level Security (ADR-0002):** RLS is enabled on the table; per-command policies restrict every row to `user_id = auth.uid()`. This is the authoritative isolation guarantee; the explicit `user_id` filter in the Route Handlers is the second layer.

## Indexes

| Index | Columns | Query it serves |
|---|---|---|
| `idx_vehicles_user_created` | `(user_id, created_at DESC)` | AC-04: list the calling Owner's vehicles ordered most-recently-added first. The leading `user_id` column also serves the FK filter + the RLS predicate, so no separate FK-only index is needed. |

## Test fixtures

- `makeVehicle(overrides)` — builds a valid `vehicles` row (random uuid `user_id`, `name: 'Test Bike'`, `type: 'bicycle'`, `notes: null`) for unit/integration tests; override any field. PII-free.
- `makeOwner()` — returns a deterministic test Owner id (`'00000000-0000-0000-0000-0000000000a1'`) for the cross-Owner isolation integration test (closes auth AC-01). No real identities — `example.test` only if emails are needed.
