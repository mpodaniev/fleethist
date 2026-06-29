---
id: T5
title: "Build collection Route Handler — GET list + POST create"
layer: "ports"
deps: ["T3", "T4"]
acs: ["AC-01", "AC-02", "AC-03", "AC-04"]
files_hint: ["src/app/api/vehicles/route.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T5 — Build collection Route Handler — GET list + POST create

## Why

The HTTP surface for listing and creating, per [ADR-0001](../adr/0001-use-route-handlers-for-vehicle-crud.md) and [openapi.yaml `/api/vehicles`](../contracts/openapi.yaml). Realizes [AC-01/02/03](../spec.md#5-acceptance-criteria) (create happy/error/invariant) and [AC-04](../spec.md#5-acceptance-criteria) (list) — the runtime flow in [sad §6](../sad.md#6-runtime-view).

## What

Create `src/app/api/vehicles/route.ts`. Resolve the Owner server-side via `supabase.auth.getUser()` (401 `auth.required` if absent). **GET** → `listVehicles(owner)` ([T4](./T4-infra-data-access.md)), return `{ items }` (200). **POST** → run the create-validator ([T3](./T3-domain-validation.md)); on failure return 400 with the coded error; on success `createVehicle` and return the `Vehicle` (201). Match the response shapes in [openapi.yaml](../contracts/openapi.yaml).

## Definition of Done

- [ ] GET returns the `{items}` envelope (200) for AC-04; 401 when no Owner session
- [ ] POST returns 201 + Vehicle on valid input (AC-01); 400 + coded error on empty name (AC-02) / unrecognized type (AC-03)
- [ ] An integration/handler test asserts each of the above outcomes
- [ ] lint + vet clean

## Notes

- The 429 soft create rate-limit response shape is reserved in the contract but its **concrete window/limit is DEFERRED** ([spec §8](../spec.md#8-open-questions)). Wire the shape only once the value is decided — do not invent a limit here; leave a TODO referencing the open question.
- Owner id comes only from the session — never from the request body.
- Distinct file from [T6](./T6-ports-item-route.md) → the two handlers can be built in parallel.
