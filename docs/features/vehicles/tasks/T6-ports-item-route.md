---
id: T6
title: "Build item Route Handler — PATCH edit + DELETE"
layer: "ports"
deps: ["T3", "T4"]
acs: ["AC-05", "AC-06", "AC-08", "AC-09", "AC-10"]
files_hint: ["src/app/api/vehicles/[id]/route.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T6 — Build item Route Handler — PATCH edit + DELETE

## Why

The HTTP surface for editing and deleting a single Vehicle, per [ADR-0001](../adr/0001-use-route-handlers-for-vehicle-crud.md) and [openapi.yaml `/api/vehicles/{id}`](../contracts/openapi.yaml). Realizes [AC-05/09/10](../spec.md#5-acceptance-criteria) (edit happy/error/invariant), [AC-06](../spec.md#5-acceptance-criteria) (delete + cascade) and the cross-Owner branch of [AC-08](../spec.md#5-acceptance-criteria) — the second [sad §6](../sad.md#6-runtime-view) flow.

## What

Create `src/app/api/vehicles/[id]/route.ts`. Resolve the Owner (401 if absent). **PATCH** → run the update-validator ([T3](./T3-domain-validation.md)); 400 on invalid; else `updateVehicle(owner, id, patch)` and return the Vehicle (200). **DELETE** → `deleteVehicle(owner, id)`, return 204. For both, a row that is missing OR owned by another Owner resolves empty → return **404 `vehicle.not_found`**, indistinguishable from non-existent (AC-08).

## Definition of Done

- [ ] PATCH returns 200 + updated Vehicle (AC-05); 400 + coded error on empty name (AC-09) / bad type (AC-10), stored row unchanged
- [ ] DELETE returns 204 and removes the row (AC-06; events cascade via the FK once that feature ships)
- [ ] A missing-or-other-Owner id returns 404 indistinguishably for both verbs (AC-08)
- [ ] A handler test asserts each outcome incl. the cross-Owner 404
- [ ] lint + vet clean

## Notes

- 404-for-other-Owner is the observable contract for AC-08 — never 403, never a body that confirms existence.
- Distinct file from [T5](./T5-ports-collection-route.md) → parallel.
