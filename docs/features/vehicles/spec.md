---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead"]
updated_at: "2026-06-21"
feature_size: "S"
---

# Spec — vehicles

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Reference module / docs / channels used:** `src/app/(protected)/vehicles/page.tsx`, `src/lib/supabase/*`, `src/middleware.ts` (auth feature code, for shared patterns: route groups, server-side Owner resolution, data isolation). Plus the interview.

## 1. Context

`fleethist` lets an Owner keep the maintenance history of their personal transport. Before any of that history can exist, the Owner needs a place to register the transport itself. Today the app authenticates the Owner (the `auth` feature) and shows an empty placeholder list — there is no way to create, view, edit, or remove a Vehicle. This feature delivers that core capability: an Owner manages their own fleet of Vehicles, each with a name and a type, optionally annotated with a free-text note.

Why now: `vehicles` is the top item on the roadmap's Next horizon and the first feature to actually read and write Owner-scoped data. The `auth` feature deferred its data-isolation acceptance criterion ("an Owner sees only their own vehicles") to this feature because that is where the first Owner-scoped data query is built — so shipping `vehicles` closes that open thread. Two later roadmap features (`events`, maintenance reminders) depend on a Vehicle existing first.

The committed approach is a straightforward owner-scoped CRUD over a single Vehicle record: create / list / edit / delete, with every operation hard-filtered to the calling Owner. The Vehicle type comes from a recognized but extensible set of seven categories (car, motorcycle, bicycle, scooter, ATV, boat, other); the set is validated in application logic so new types can be added later without a data migration.

Traceability: this feature closes the AC-01 data-isolation open question in [auth/spec.md](../auth/spec.md) §8 ("shows only their own vehicles") and establishes the first real (non-mock) Owner-scoped integration test for that boundary — committed in the §6 data-isolation-correctness row. The data-isolation enforcement here is the realization of the boundary the `auth` middleware only guards at the page level.

## 2. Goals

- An Owner can build and maintain their own fleet — adding, viewing, editing, and removing Vehicles — without any other Owner ever seeing or affecting those records.
- Every Vehicle is unambiguously categorized by a recognized type, so the downstream `events` and reminder features have a reliable basis for type-specific behavior.
- Registering a Vehicle is low-friction: only a name and a type are required; everything else is optional.

## 3. Non-goals

- **Maintenance events** — recording, listing, or editing service events against a Vehicle is the separate `events` feature; this feature only manages the Vehicle record and removes its events on delete.
- **Rich Vehicle attributes** — brand/model, year, mileage, photos, and similar fields are deferred; only name, type, and an optional note ship now.
- **Sharing or transferring a Vehicle** between Owners — each Vehicle belongs to exactly one Owner; there is no collaboration or ownership transfer.
- **Bulk operations / import-export** of Vehicles — out of scope for this release.
- **Name uniqueness** — not enforced; an Owner may register multiple Vehicles with the same name (a name is a label, not an identifier).

## 4. User stories

### US-01: Add a vehicle
**As an** Owner
**I want** to add a Vehicle with a name and a type (and optionally a note)
**So that** I can start recording its maintenance history

### US-02: View my vehicles
**As an** Owner
**I want** to see the list of my Vehicles
**So that** I can pick one to work with or confirm what I have registered

### US-03: Edit a vehicle
**As an** Owner
**I want** to change a Vehicle's name, type, or note
**So that** I can correct a mistake or keep its details current

### US-04: Delete a vehicle
**As an** Owner
**I want** to remove a Vehicle I no longer track
**So that** my list stays relevant and uncluttered

### US-05: Keep my fleet private
**As an** Owner
**I want** my Vehicles to be visible and editable only by me
**So that** no other Owner can see or change my records

## 5. Acceptance criteria

### AC-01 (US-01) — happy path
**Given** an Owner is signed in
**When** the Owner submits a new Vehicle with a non-empty name and a recognized type
**Then** the system records the Vehicle — including the optional note when one is provided, and with the name's surrounding whitespace trimmed — against that Owner, and it appears in the Owner's vehicles list

### AC-02 (US-01) — error
**Given** an Owner is signed in
**When** the Owner submits a new Vehicle whose name is empty or only whitespace
**Then** the system blocks the creation and tells the Owner that a name is required, and no Vehicle is recorded

### AC-03 (US-01) — domain invariant
**Given** an Owner is signed in
**When** the Owner submits a Vehicle whose type — compared after ignoring surrounding whitespace and letter case — is not one of the recognized vehicle types
**Then** the system blocks the creation and tells the Owner that the type is not recognized, naming the recognized types

### AC-04 (US-02) — happy path
**Given** an Owner is signed in and has registered one or more Vehicles
**When** the Owner opens their vehicles list
**Then** the system shows every Vehicle that Owner registered, with its name and type; each listed Vehicle offers edit and delete actions, and the optional note is shown when adding or editing a Vehicle; if the Owner has none, the system shows an empty-state message inviting them to add their first Vehicle

### AC-05 (US-03) — happy path
**Given** an Owner owns a Vehicle
**When** the Owner changes its name, type, or note to valid values and saves
**Then** the system records the updated details and the list reflects the change

### AC-06 (US-04) — cross-context — _partially deferred (see §8)_
**Given** an Owner owns a Vehicle that has maintenance events recorded against it
**When** the Owner confirms deletion of that Vehicle
**Then** the system removes the Vehicle together with all of its maintenance events, and the Vehicle no longer appears in the Owner's list

> **Coverage note (review 2026-06-21):** the Vehicle-removal half ships and is tested now. The *event-cascade* half cannot be realized until the `events` table exists (separate `events` feature) — the `ON DELETE CASCADE` FK that fulfils it is declared there. Do **not** book AC-06 as fully done until `events` lands its cascade integration test. Tracked in §8.

### AC-07 (US-04) — error / safety
**Given** an Owner chooses to delete a Vehicle
**When** the deletion has not been explicitly confirmed by the Owner
**Then** the system does not remove the Vehicle and keeps it in the list

### AC-08 (US-05) — authorization
**Given** two Owners each have their own Vehicles
**When** one Owner attempts to view, edit, or delete a Vehicle belonging to the other Owner
**Then** the system denies the action and does not reveal that the other Owner's Vehicle exists — the observable response is indistinguishable from that for a Vehicle that does not exist

### AC-09 (US-03) — error
**Given** an Owner owns a Vehicle
**When** the Owner saves an edit whose name is empty or only whitespace
**Then** the system blocks the change and tells the Owner that a name is required, and the Vehicle's stored details are unchanged

### AC-10 (US-03) — domain invariant
**Given** an Owner owns a Vehicle
**When** the Owner saves an edit whose type is not one of the recognized vehicle types
**Then** the system blocks the change and tells the Owner that the type is not recognized, naming the recognized types, and the Vehicle's stored details are unchanged

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Latency p95 — create / edit / delete a Vehicle | ≤ 300 ms | server-side request log, excluding client network roundtrip |
| Latency p95 — load the vehicles list | ≤ 200 ms | server-side request log |
| Availability | ≥ 99.5% excluding upstream (auth / data provider) outages | monthly uptime window |
| Data isolation correctness | 100% — every read and write of a Vehicle is filtered to the calling Owner; zero cross-Owner reads/writes | integration test asserts an Owner cannot read or mutate another Owner's Vehicle (closes auth AC-01) |

## 6.1 Security / privacy

- **Data classification:** Confidential — a Vehicle record is tied to a real Owner identity and forms the spine of their personal maintenance history.
- **Personal data touched:** Vehicle name (free text, may contain a personally chosen label), optional note (free text). No new identity fields beyond the Owner association established by `auth`.
- **AuthZ/AuthN impact:** All Vehicle operations require an active Owner session (already enforced for protected pages by `auth`). Every Vehicle read and write is additionally filtered by the calling Owner, so one Owner can never reach another Owner's data even with a guessed identifier.
- **Abuse cases:**
  - *Cross-Owner access via a guessed Vehicle identifier*: the system filters every operation by the calling Owner and denies access without confirming the record exists.
  - *Injection through the name or note free-text fields*: input is treated as data, never executed or interpolated into a query; the fields are length-bounded.
  - *Spam-create of many Vehicles*: create is rate-limited per Owner (limit confirmed in §8).
  - *Unrecognized or tampered type value*: the system validates the type against the recognized set and rejects anything outside it (AC-03).
  - *Accidental deletion*: the interface requires the Owner to explicitly confirm a deletion before it is issued — a UI safeguard (AC-07), not an API-enforced confirmation contract.
- **Security review:** Required — this is the first feature to read and write Owner-scoped data and it implements the data-isolation boundary deferred from `auth`.

## 7. Metrics / KPIs

- **Vehicle creation success rate** — baseline: 0 (new feature), target: ≥ 98% of submitted create attempts with valid input succeed within 30 days of launch.
- **Owner activation** — baseline: 0, target: ≥ 80% of active Owners have at least one Vehicle registered within 30 days of launch.
- **Cross-Owner data exposure incidents** — baseline: 0, target: 0 confirmed incidents of one Owner accessing another Owner's Vehicle (ongoing).

## 8. Open questions

- [ ] What is the default sort order of the vehicles list? Default now: most recently added first. — owner: Mykhailo Podaniev, due: before sdd:design
- [ ] Is there a per-Owner create rate limit and/or a maximum Vehicle count, and what value? Default now: a soft create rate limit, no hard count cap. — owner: Mykhailo Podaniev, due: before sdd:tasks
- [ ] What maximum lengths apply to the name and note fields? Default now: name ≤ 100 chars, note ≤ 2000 chars. — owner: Mykhailo Podaniev, due: before sdd:data-model
- [ ] **Deliberate data-model changes vs CLAUDE.md** — this spec adds an optional `notes` field to a Vehicle (CLAUDE.md's `vehicles` schema has none) and widens the `type` set from 3 values (`bike`/`car`/`other`) to 7 with revised codes (`bicycle`, `motorcycle`, `scooter`, `atv`, `boat`, …). Both are intentional and must be carried into the schema. Default now: apply both as deliberate extensions; update CLAUDE.md's data model accordingly. — owner: Mykhailo Podaniev, due: before sdd:data-model
- [x] **AC-08 isolation proof is CI-gated (review 2026-06-21) — CLOSED 2026-06-28** — the cornerstone cross-Owner isolation suite (`src/__tests__/vehicles/isolation-integration.test.ts`) is `describe.skip` whenever the `VEHICLES_IT_*` env vars are absent, so it does **not** run locally; the RLS row-level guarantee (ADR-0002's authoritative layer) is only exercised when CI provisions an ephemeral Postgres + two seeded Owner tokens (the local unit tests pin only the explicit `.eq('user_id', …)` filter, the second layer). **Gate satisfied:** the `.github/workflows/ci.yml` job runs the suite green against a real RLS-enabled Postgres (`supabase start` + two seeded Owner tokens), so AC-08 / the §6 100%-isolation NFR / QG-1 are now proven, not just asserted. Surfaced one latent migration bug en route — the table lacked explicit GRANTs for the API roles, fixed in the create-vehicles migration. — owner: Mykhailo Podaniev, due: before merge
- [ ] **AC-06 event-cascade deferred to `events` feature (review 2026-06-21)** — vehicle deletion ships and is tested; the `ON DELETE CASCADE` removal of a Vehicle's maintenance events cannot be realized or tested until the `events` table exists. The delete-confirm UI copy no longer promises event removal. Re-verify AC-06's cascade half when `events` lands. — owner: Mykhailo Podaniev, due: with events feature

## Test plan

> Size S → test plan lives inline here. Levels are generic (unit / integration / component / e2e-through-UI / load); the concrete runners are detected by `implement` against the repo. Every §5 acceptance criterion maps to ≥1 named test; every error / authorization criterion has its own dedicated row.

### Coverage table — AC → test

| AC | Test (named from intent) | Level(s) | Notes |
|---|---|---|---|
| AC-01 | `trims surrounding whitespace from the name` | unit | name-normalization rule, no I/O |
| AC-01 | `accepts a recognized type after trim + lowercase normalization` | unit | type-normalization + recognition rule |
| AC-01 | `creates a vehicle scoped to the Owner and it appears in that Owner's list` | integration | real insert + read-back; persists optional note |
| AC-02 | `empty-or-whitespace name on create is rejected with a name-required message` | unit | dedicated error row — validator only |
| AC-02 | `a create with an empty name records no vehicle` | integration | dedicated error row — asserts nothing written |
| AC-03 | `an unrecognized type on create is rejected, naming the recognized types` | unit | dedicated error row — message lists the 7 types |
| AC-03 | `a create with an unrecognized type records no vehicle` | integration | dedicated error row — asserts nothing written |
| AC-04 | `lists every vehicle the Owner registered, with name and type, newest first` | integration | exercises `idx_vehicles_user_created` recency sort |
| AC-04 | `an Owner with no vehicles sees the empty-state invitation` | component | empty-state UI rendered in isolation |
| AC-05 | `editing name, type, or note to valid values persists and the list reflects it` | integration | real update + read-back |
| AC-06 | `deleting a vehicle cascades and removes its maintenance events` | integration | DB `ON DELETE CASCADE` on `events.vehicle_id`; realizes AC-06 |
| AC-07 | `delete is not issued until the Owner explicitly confirms` | component | UI safeguard — confirm dialog gates the action; not an API contract |
| AC-08 | `an Owner cannot read another Owner's vehicle — response is indistinguishable from non-existent` | integration | **cornerstone** — closes auth AC-01; covers read |
| AC-08 | `an Owner cannot edit or delete another Owner's vehicle` | integration | dedicated authorization row — covers mutate; RLS + explicit filter |
| AC-09 | `empty-or-whitespace name on edit is rejected with a name-required message` | unit | dedicated error row — validator only |
| AC-09 | `a rejected edit leaves the stored vehicle unchanged` | integration | dedicated error row — read-back asserts no mutation |
| AC-10 | `an unrecognized type on edit is rejected, naming the recognized types` | unit | dedicated error row |
| AC-10 | `a rejected type edit leaves the stored vehicle unchanged` | integration | dedicated error row — read-back asserts no mutation |

### Integration strategy — real, ephemeral dependency

- **Dependency:** a throwaway real Postgres (testcontainers-style — a disposable instance spun up for the suite and torn down after), **with RLS enabled** so the AC-08 isolation tests exercise the authoritative guarantee (ADR-0002), not a mock. A mocked datastore is an anti-pattern here — it would not prove the cross-Owner boundary.
- **Seed:** factories from `data-model.md` — `makeVehicle(overrides)` for valid rows, `makeOwner()` for the deterministic second Owner in the AC-08 isolation tests. PII-free fixtures.
- **Cleanup boundary:** container per suite; `vehicles` truncated per test (its `events` children cascade) so no leftover state crosses tests.

### Load (§6 numeric NFRs — advisory, run pre-release, not per-PR)

Run with the load tool already in the repo, or e.g. k6 / Locust.

| Scenario | Target rate | Duration | Metric & threshold |
|---|---|---|---|
| create / edit / delete a Vehicle | 20 req/s, single Owner | 2 min | p95 server-side ≤ 300 ms |
| load the vehicles list | 50 req/s, single Owner | 2 min | p95 server-side ≤ 200 ms |

(The §6 data-isolation-correctness NFR carries no rate — it is verified functionally by the AC-08 integration rows, not by a load scenario.)

### CI placement

- **Every PR:** unit + component + integration (fast, and the AC-08 isolation rows must gate every change to Owner-scoped queries).
- **Pre-release / scheduled:** the two load scenarios above (advisory thresholds).
