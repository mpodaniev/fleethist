# Data-model audit — vehicles (2026-06-21)

## Staged migrations (NOT in the live tree)

- `docs/features/vehicles/migrations/01_create_vehicles.up.sql`
- `docs/features/vehicles/migrations/01_create_vehicles.down.sql`

**Migrations are staged — not yet in the live `migrations/` tree.** `implement` promotes them when the feature is actually built.

## Promote-time convention hint

The repo has **no live `migrations/` tree and no migration tool detected** (Supabase-managed schema; CLAUDE.md carries the canonical DDL). At promotion, `implement` should place the SQL wherever the project then manages migrations (e.g. a `supabase/migrations/<timestamp>_create_vehicles.sql` if Supabase CLI migrations are adopted, or apply via the Supabase SQL editor). Naming/numbering is assigned at promote-time — the feature-local `01_` ordinal only preserves intra-feature order (single file here).

## Convention deviations (deliberate, spec §8)

| Deviation from CLAUDE.md | Driver | Status |
|---|---|---|
| `notes text` column added | spec §3 / §8 — optional note ships now | Applied |
| `type` set widened 3 → 7 codes, app-validated (no DB enum/CHECK) | spec §1 / CONTEXT glossary — extensible without migration | Applied |
| `created_at timestamptz` added | spec §8 — "most recently added first" sort needs a recency key (uuid v4 is random) | Applied |
| `user_id` FK gets `ON DELETE CASCADE` | sensible cleanup when an Owner is deleted; CLAUDE.md left it unspecified | Applied (flagged) |

**Follow-up (spec §8):** CLAUDE.md's `## Data Model` still shows the old 3-type, no-`notes`, no-`created_at` schema. Spec §8 calls for updating it to match. Not edited here (project-convention file) — recommended as a small follow-up edit.

## Drift findings

None — no `vehicles` domain layer / structs exist yet (only the placeholder page `src/app/(protected)/vehicles/page.tsx`). Nothing to map against the DDL.

## Self-checks

1. **Naming** — `vehicles`, `user_id`, snake_case, `public` schema, `gen_random_uuid()` → matches CLAUDE.md. ✓
2. **Down reversibility** — TABLE→DROP TABLE, INDEX→DROP INDEX, 4 POLICY→4 DROP POLICY. ✓
3. **FK indexes** — `user_id` FK covered by `idx_vehicles_user_created` (leading column). ✓
4. **Convention adherence** — follows CLAUDE.md; deliberate divergences flagged above. ✓

## Open TBDs

None. The §8 OQs due before this stage (name/note lengths ≤100/≤2000, the schema extensions) are all resolved into the model with accepted defaults.
