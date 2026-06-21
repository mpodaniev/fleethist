---
id: T10
title: "Add cross-Owner isolation integration test"
layer: "tests"
deps: ["T5", "T6"]
acs: ["AC-08"]
files_hint: ["src/__tests__/vehicles/isolation-integration.test.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T10 — Add cross-Owner isolation integration test

## Why

The committed proof of the data-isolation boundary — the [spec §6](../spec.md#6-non-functional-requirements) data-isolation-correctness NFR and [QG-1](../sad.md#10-quality-requirements). Closes the AC-01 isolation question deferred from `auth`. Realizes [AC-08](../spec.md#5-acceptance-criteria) end-to-end through the handlers.

## What

Create `src/__tests__/vehicles/isolation-integration.test.ts` (mirroring the `auth` integration-test layout). Using two test Owners (`makeOwner()` / `makeVehicle()` fixtures from [data-model.md](../data-model.md)): create a Vehicle for Owner A, then assert Owner B cannot **read** it (absent from B's list), **edit** it (404), or **delete** it (404) — each indistinguishable from a non-existent Vehicle. Exercise the real handlers ([T5](./T5-ports-collection-route.md)/[T6](./T6-ports-item-route.md)) against the RLS + explicit-filter path.

## Definition of Done

- [ ] Owner B's list never contains Owner A's Vehicle
- [ ] Owner B's PATCH and DELETE of Owner A's id both return 404 (AC-08)
- [ ] The test fails if either the RLS policy ([T1](./T1-migration-vehicles-table.md)) or the explicit filter ([T4](./T4-infra-data-access.md)) is removed
- [ ] lint + vet clean

## Notes

- This is the regression guard for the [sad §11](../sad.md#11-risks-and-technical-debt) RLS/filter-drift risk — it must catch the removal of either layer.
- No real identities — fixtures are PII-free (`example.test` only if an email is ever needed).
