---
id: T1
title: "Create vehicles table with Owner-scoped RLS + recency index"
layer: "migration"
deps: []
acs: ["AC-04", "AC-06", "AC-08"]
files_hint: ["docs/features/vehicles/migrations/01_create_vehicles.up.sql", "docs/features/vehicles/migrations/01_create_vehicles.down.sql"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T1 — Create vehicles table with Owner-scoped RLS + recency index

## Why

The first Owner-scoped data store. Realizes the storage + isolation backstop for the whole feature: the table from [data-model.md](../data-model.md), the recency index for [AC-04](../spec.md#5-acceptance-criteria), the FK that enables cascade-on-delete ([AC-06](../spec.md#5-acceptance-criteria)), and the RLS policies that are the authoritative isolation guarantee of [ADR-0002](../adr/0002-enforce-owner-isolation-with-rls-and-explicit-filter.md) ([AC-08](../spec.md#5-acceptance-criteria)).

## What

Promote the **staged** migration pair `docs/features/vehicles/migrations/01_create_vehicles.{up,down}.sql` into the live `migrations/` tree (none exists yet — `implement` creates it with the real sequence number). The up migration already creates `public.vehicles` (uuid PK, `user_id` FK → `auth.users` ON DELETE CASCADE, `name`/`type` text, nullable `notes`, `created_at timestamptz`), the `idx_vehicles_user_created (user_id, created_at DESC)` index, enables RLS, and adds the four per-command `user_id = auth.uid()` policies. Verify the down migration reverts cleanly.

## Definition of Done

- [ ] The staged migration is promoted to live `migrations/`, applies cleanly, and the `down` reverts cleanly
- [ ] `public.vehicles` exists with the columns + types from [data-model.md](../data-model.md)
- [ ] `idx_vehicles_user_created (user_id, created_at DESC)` exists
- [ ] RLS is enabled and the four policies (select/insert/update/delete, `user_id = auth.uid()`) are present

## Notes

- Type validation is **app-side** — no DB enum/CHECK on `type` (extensible without a migration). Do not add one.
- The `events` FK / cascade is realized by the future `events` feature; this task only lands the parent table.
- `layer: migration` is serialized by `implement` — it runs first in the ordered migration sequence.
