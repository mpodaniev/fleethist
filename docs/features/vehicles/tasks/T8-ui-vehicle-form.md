---
id: T8
title: "Build the create/edit vehicle form (Mantine)"
layer: "ui"
deps: ["T2", "T5", "T6"]
acs: ["AC-01", "AC-04", "AC-05"]
files_hint: ["src/app/(protected)/vehicles/components/VehicleForm.tsx"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T8 — Build the create/edit vehicle form (Mantine)

## Why

The Owner's create + edit surface. Realizes the input half of [AC-01](../spec.md#5-acceptance-criteria) (add) and [AC-05](../spec.md#5-acceptance-criteria) (edit), and the note-shown-on-add/edit detail of [AC-04](../spec.md#5-acceptance-criteria).

## What

Create `components/VehicleForm.tsx` — a Mantine form (e.g. modal) with a name `TextInput`, a `Select` populated from `RECOGNIZED_VEHICLE_TYPES` ([T2](./T2-domain-types.md)), and an optional note `Textarea`. Create mode posts to `POST /api/vehicles` ([T5](./T5-ports-collection-route.md)); edit mode pre-fills and posts to `PATCH /api/vehicles/{id}` ([T6](./T6-ports-item-route.md)). Surface the API's coded validation errors (`vehicle.name_required`, `vehicle.type_not_recognized`) as field errors, and refresh the list on success. Reuse existing Mantine primitives.

## Definition of Done

- [ ] Create submits name+type(+note) and the new Vehicle appears in the list (AC-01)
- [ ] Edit pre-fills, saves changes, and the list reflects them (AC-05)
- [ ] The note field is present on both add and edit (AC-04)
- [ ] Server 400 coded errors render as inline field errors
- [ ] A component test covers the create + edit submit paths and error rendering
- [ ] lint clean

## Notes

- The form is the client UI; all validation authority stays server-side ([T3](./T3-domain-validation.md)) — the form only mirrors errors, it is not the source of truth.
- Type options come from T2's exported set, never a hardcoded list.
