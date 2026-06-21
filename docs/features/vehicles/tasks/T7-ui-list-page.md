---
id: T7
title: "Render the vehicles list page + empty state"
layer: "ui"
deps: ["T4"]
acs: ["AC-04"]
files_hint: ["src/app/(protected)/vehicles/page.tsx", "src/app/(protected)/vehicles/components/VehicleList.tsx"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T7 — Render the vehicles list page + empty state

## Why

The Owner's primary view, replacing today's placeholder `src/app/(protected)/vehicles/page.tsx`. Realizes the list half of [AC-04](../spec.md#5-acceptance-criteria) and the building-block UI in [sad §5](../sad.md#5-building-block-view).

## What

Turn `(protected)/vehicles/page.tsx` into a server component that reads `listVehicles(owner)` ([T4](./T4-infra-data-access.md)) — sharing the server-side helper rather than fetching its own API, allowed by [ADR-0001](../adr/0001-use-route-handlers-for-vehicle-crud.md). Render a Mantine list of each Vehicle (name + type, recency-first) with edit/delete action slots, and an empty-state message inviting the Owner to add their first Vehicle when there are none. Add `components/VehicleList.tsx` for the row rendering. Reuse existing Mantine primitives — introduce a new component only where no primitive fits.

## Definition of Done

- [ ] The page lists every Vehicle of the Owner (name + type) most-recently-added first
- [ ] Each row exposes edit + delete actions (wired by [T8](./T8-ui-vehicle-form.md)/[T9](./T9-ui-delete-confirm.md))
- [ ] The empty state shows the add-your-first invitation when the list is empty
- [ ] A component test asserts both the populated list and the empty state
- [ ] lint clean

## Notes

- Reads through the shared helper (server component); mutations are NOT done here — they go through the API via T8/T9.
- The action slots are placeholders this task lands; the form/confirm tasks mount into them.
