---
id: T9
title: "Add delete-confirmation UI safeguard"
layer: "ui"
deps: ["T6"]
acs: ["AC-06", "AC-07"]
files_hint: ["src/app/(protected)/vehicles/components/DeleteVehicleConfirm.tsx"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T9 — Add delete-confirmation UI safeguard

## Why

The accidental-deletion safeguard. Realizes [AC-07](../spec.md#5-acceptance-criteria) (no delete without explicit confirmation — a UI safeguard, not an API contract, per [spec §6.1](../spec.md#61-security--privacy)) and the UI half of [AC-06](../spec.md#5-acceptance-criteria).

## What

Create `components/DeleteVehicleConfirm.tsx` — a Mantine confirm dialog wired to the list's delete action. Confirming issues `DELETE /api/vehicles/{id}` ([T6](./T6-ports-item-route.md)) and refreshes the list; dismissing issues nothing and leaves the Vehicle in place. Reuse Mantine's confirm-modal primitive.

## Definition of Done

- [ ] Triggering delete opens a confirm dialog naming the Vehicle
- [ ] Dismissing issues no request and the Vehicle stays in the list (AC-07)
- [ ] Confirming issues DELETE, the Vehicle (and its future events) are removed, list refreshes (AC-06)
- [ ] A component test covers the confirm + dismiss paths
- [ ] lint clean

## Notes

- The confirmation is purely client-side — the API itself does not require a confirm flag (AC-07 is explicitly a UI safeguard).
