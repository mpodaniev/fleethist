---
id: T3
title: "Implement vehicle input validation (name, type normalize+check, note bounds)"
layer: "domain"
deps: ["T2"]
acs: ["AC-01", "AC-02", "AC-03", "AC-09", "AC-10"]
files_hint: ["src/lib/vehicles/validation.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T3 — Implement vehicle input validation

## Why

The centralized, unit-testable validation choke point [ADR-0001](../adr/0001-use-route-handlers-for-vehicle-crud.md) exists for. Encodes the name/type/note rules from [sad §8](../sad.md#8-crosscutting-concepts) and [AC-01/02/03/09/10](../spec.md#5-acceptance-criteria), shared by both Route Handlers.

## What

Create `src/lib/vehicles/validation.ts`: trim `name`, require non-empty after trim, bound ≤100 chars; bound `notes` ≤2000 chars (optional); normalize `type` (trim + lowercase) then check against `RECOGNIZED_VEHICLE_TYPES` from [T2](./T2-domain-types.md). On failure return the coded error matching [openapi.yaml](../contracts/openapi.yaml) (`vehicle.name_required`, `vehicle.type_not_recognized` with the recognized list in `details`). Expose both a create-validator (name+type required) and an update-validator (partial, ≥1 field).

## Definition of Done

- [ ] Unit tests pass: name trimmed + required (≤100); note ≤2000; type normalized then checked
- [ ] Each failure yields its exact `code` + message + (for type) the recognized list, per openapi
- [ ] Update-validator accepts a partial body and rejects an empty one
- [ ] lint clean

## Notes

- Validation is normalization-then-check: AC-03/AC-10 fold case/whitespace variants to a canonical code before rejecting.
- No I/O here — pure functions over a parsed body; the handlers ([T5](./T5-ports-collection-route.md)/[T6](./T6-ports-item-route.md)) call them.
