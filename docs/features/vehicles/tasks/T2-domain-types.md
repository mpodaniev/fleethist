---
id: T2
title: "Define recognized vehicle type set + Vehicle DTO"
layer: "domain"
deps: []
acs: ["AC-03", "AC-10"]
files_hint: ["src/lib/vehicles/types.ts"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T2 — Define recognized vehicle type set + Vehicle DTO

## Why

The single source of truth for the recognized vehicle types every other layer reads — the validator ([T3](./T3-domain-validation.md)), the form select ([T8](./T8-ui-vehicle-form.md)), and the API contract. Backs [AC-03](../spec.md#5-acceptance-criteria) / [AC-10](../spec.md#5-acceptance-criteria) and mirrors [openapi.yaml `VehicleType`](../contracts/openapi.yaml).

## What

Create `src/lib/vehicles/types.ts` exporting `RECOGNIZED_VEHICLE_TYPES` (the 7 canonical lowercase codes `car, motorcycle, bicycle, scooter, atv, boat, other`, in that order — [sad §8](../sad.md#8-crosscutting-concepts) / [CONTEXT glossary](../CONTEXT.md)), the `VehicleType` union, and the `Vehicle` DTO type matching the openapi response schema (`id, name, type, notes, created_at` — `user_id` is never exposed).

## Definition of Done

- [ ] `RECOGNIZED_VEHICLE_TYPES` exports exactly the 7 codes in the canonical order
- [ ] `VehicleType` / `Vehicle` types match [openapi.yaml](../contracts/openapi.yaml) (no `user_id` on the DTO)
- [ ] A unit test asserts the set's contents and order
- [ ] lint clean

## Notes

- Shares the `src/lib/vehicles/` directory with [T3](./T3-domain-validation.md) but a different file — no lane conflict; T3 depends on this.
- Keep this a pure data/types module: no Supabase, no React imports.
