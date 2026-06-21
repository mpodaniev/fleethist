---
id: T4
title: "Add Owner-scoped vehicles data-access helper"
layer: "infra"
deps: ["T1", "T2"]
acs: ["AC-04", "AC-08"]
files_hint: ["src/lib/vehicles/queries.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T4 — Add Owner-scoped vehicles data-access helper

## Why

The shared, auditable place where the **explicit `user_id` filter** of [ADR-0002](../adr/0002-enforce-owner-isolation-with-rls-and-explicit-filter.md) is applied to every read and write (the second isolation layer behind RLS). Lets the list page share a server-side read without inlining Supabase, per [ADR-0001](../adr/0001-use-route-handlers-for-vehicle-crud.md). Backs [AC-04](../spec.md#5-acceptance-criteria) (recency-ordered list) and [AC-08](../spec.md#5-acceptance-criteria) (fail-closed isolation).

## What

Create `src/lib/vehicles/queries.ts` using the existing `src/lib/supabase/server.ts` Owner-aware client: `listVehicles(owner)` (ordered `created_at DESC`), `createVehicle(owner, data)`, `updateVehicle(owner, id, patch)`, `deleteVehicle(owner, id)`. Every query carries an explicit `.eq('user_id', owner)` filter; update/delete of a row not owned by the caller resolve to empty (→ the handler maps to 404). Map rows to the `Vehicle` DTO from [T2](./T2-domain-types.md) (omit `user_id`).

## Definition of Done

- [ ] All four helpers carry the explicit `user_id` filter; `listVehicles` orders `created_at DESC`
- [ ] An integration test confirms `listVehicles` returns only the calling Owner's rows
- [ ] update/delete on a non-owned id return an empty/affected-0 result the handler can map to 404
- [ ] lint clean

## Notes

- RLS ([T1](./T1-migration-vehicles-table.md)) + this explicit filter are **both** required — [sad §11](../sad.md#11-risks-and-technical-debt) flags the drift risk; never ship one without the other.
- Shares `src/lib/vehicles/` with T2/T3 but a distinct file — no lane conflict.
