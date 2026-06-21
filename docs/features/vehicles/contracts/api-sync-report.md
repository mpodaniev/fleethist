---
status: Draft
owner: "Mykhailo Podaniev"
updated_at: "2026-06-21"
feature_size: "S"
---

# API sync report — vehicles

Drift check for `contracts/openapi.yaml`, derived from `data-model.md` + `sad.md` §6 + `spec.md` §4/§5.

**Interface kind.** `sad.md` frontmatter declares `target_surfaces: [web-frontend]` — a UI surface that
normally *consumes* a backend contract. But ADR-0001 places all CRUD in Next.js Route Handlers
(`src/app/api/vehicles`). Those handlers are the HTTP boundary the React UI calls, so this OpenAPI fixes
that internal interface. No separate backend exists; no async flows → **no `events.md`**.

## Section A — field-origins

| schema_path | origin | confidence |
|---|---|---|
| `Vehicle.id` | data-model.md → `vehicles.id` (uuid PK) | high |
| `Vehicle.name` | data-model.md → `vehicles.name` (≤100, trimmed, non-empty) | high |
| `Vehicle.type` | data-model.md → `vehicles.type` (recognized set of 7) | high |
| `Vehicle.notes` | data-model.md → `vehicles.notes` (nullable, ≤2000) | high |
| `Vehicle.created_at` | data-model.md → `vehicles.created_at` (timestamptz) | high |
| `VehicleCreate.name` | data-model.md → `vehicles.name` (AC-01/02) | high |
| `VehicleCreate.type` | data-model.md → `vehicles.type`; normalize+check (AC-03) | high |
| `VehicleCreate.notes` | data-model.md → `vehicles.notes` (optional) | high |
| `VehicleUpdate.name` | data-model.md → `vehicles.name` (AC-09) | high |
| `VehicleUpdate.type` | data-model.md → `vehicles.type` (AC-10) | high |
| `VehicleUpdate.notes` | data-model.md → `vehicles.notes` | high |
| `VehicleType.enum` | data-model.md §extensions + CONTEXT glossary (7 codes) | high |
| `VehicleList.items` | derived (plain list envelope — see deviation D1) | high |
| `Error.code/message/details` | skill convention (unified envelope) | high |

No `low`/`medium` rows: `user_id` is server-set (never in request/response), so it has no schema field; every
contract field maps to a real `data-model.md` column.

## Section B — drift findings (4-point checklist)

1. **Endpoint ↔ data-model** *(core)* — ✓. All four operations read/write `vehicles`: `listVehicles` (read),
   `createVehicle` (insert), `updateVehicle` (update), `deleteVehicle` (delete + cascade). Each maps to a §4
   story (US-02/01/03/04).
2. **Error code ↔ repo error definition** *(core)* — ✓ (qualified). The API layer (`src/app/api/`) does not
   exist yet (greenfield per SAD §3 brownfield note); **no central error registry found**. The codes
   (`vehicle.name_required`, `vehicle.type_not_recognized`, `vehicle.not_found`, `vehicle.rate_limited`,
   `auth.required`) are the contract's **proposal** — reconcile when the repo defines them (likely
   `src/lib/vehicles/`).
3. **Validation ↔ constraint** *(core)* — ✓. `name` minLength 1 / maxLength 100, `notes` maxLength 2000,
   `VehicleType` enum of 7 — all match `data-model.md` app-enforced bounds. No conflicts.
4. **OpenAPI ↔ sequence** *(supporting)* — ✓. §6 Flow 1 (create happy → `201`; trim/validate → `400`) and
   Flow 2 (cross-Owner query empty → `404`, indistinguishable from non-existent, AC-08) both have matching
   responses.

**Result: 4/4 ✓ (point 2 qualified — no registry yet). No core failure, no pause.**

## Back-feed — coverage cross-check

| spec §5 AC | covered by |
|---|---|
| AC-01 create happy | `POST /api/vehicles` → 201 |
| AC-02 name empty | `POST` → 400 `vehicle.name_required` |
| AC-03 type not recognized | `POST` → 400 `vehicle.type_not_recognized` (details.recognized) |
| AC-04 list + empty state | `GET /api/vehicles` → 200 `{items}` (empty array = empty state) |
| AC-05 edit happy | `PATCH /api/vehicles/{id}` → 200 |
| AC-06 delete + cascade | `DELETE /api/vehicles/{id}` → 204 (cascade via events FK) |
| AC-07 delete confirmation | **UI safeguard, not an API contract** — spec §6.1 states this explicitly; intentionally out of the contract |
| AC-08 cross-Owner denied | `PATCH`/`DELETE` → 404 `vehicle.not_found` (= non-existent) |
| AC-09 edit name empty | `PATCH` → 400 `vehicle.name_required` |
| AC-10 edit type not recognized | `PATCH` → 400 `vehicle.type_not_recognized` |

Every operation maps to a §4 story + ≥1 AC. Every §6 `alt`-branch has a response. **No sequence gaps, no
uncovered ACs, no orphan operations.**

## Accepted deviations (deliberate — not unresolved drift)

- **D1 — plain `{items}` list, no cursor pagination.** The skill default is cursor pagination. Deviated to a
  plain envelope: a personal fleet is small (SAD §7: one table is comfortable well beyond personal scale) and
  create is rate-limited. **User-confirmed.** Reconcile to cursor pagination only if shared/team ownership is
  ever introduced.
- **D2 — `SupabaseSession` cookie auth, not `BearerAuth`.** The app resolves the Owner server-side from the
  Supabase session cookie (`@supabase/ssr`, SAD §2/§8); there is no bearer token. The security scheme reflects
  the real mechanism. Justified by SAD constraints (no ADR needed).
- **D3 — unversioned paths `/api/vehicles`, not `/api/v1/...`.** These are the actual Next.js Route Handler
  paths (SAD §5). URL versioning of a single-deploy fullstack internal API adds no value at size S; revisit if
  the API is ever exposed to third-party consumers.

## Deferred / open

- **429 rate-limit value/window** — declared in the contract (`vehicle.rate_limited`) with shape reserved;
  the concrete limit is an open question (spec §8, owner: Mykhailo Podaniev, due: before sdd:tasks). Tighten
  the `429` description with the value via `--reconcile` once decided.
- **Error registry** — codes are the contract's proposal until the `src/app/api/` layer defines them
  (drift point 2).
