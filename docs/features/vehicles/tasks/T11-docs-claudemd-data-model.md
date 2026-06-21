---
id: T11
title: "Update CLAUDE.md data model to the shipped schema"
layer: "docs"
deps: ["T1"]
acs: ["AC-03"]
files_hint: ["CLAUDE.md"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T11 — Update CLAUDE.md data model to the shipped schema

## Why

[spec §8](../spec.md#8-open-questions) and the [data-model.md](../data-model.md) accepted debt: this feature deliberately supersedes CLAUDE.md's legacy `vehicles` schema (3 types `bike`/`car`/`other`, no notes) with the shipped one. Leaving CLAUDE.md stale would mislead the downstream `events` and reminder features. Touches the recognized-type set behind [AC-03](../spec.md#5-acceptance-criteria).

## What

Update the `vehicles` block in `CLAUDE.md`'s Data Model section to reflect the shipped schema: the 7 recognized types (`car`/`motorcycle`/`bicycle`/`scooter`/`atv`/`boat`/`other`, validated in app logic — no DB enum), the optional `notes text`, and `created_at timestamptz`. Note the type set is app-validated and extensible without a migration.

## Definition of Done

- [ ] CLAUDE.md's `vehicles` schema lists the 7 types + `notes` + `created_at`
- [ ] The legacy 3-type/no-notes block is removed (no stale duplicate)
- [ ] The note about app-side type validation (extensible, no migration) is present

## Notes

- Docs-only, no code — independent of the implementation tasks except that it should reflect the schema landed by [T1](./T1-migration-vehicles-table.md).
- Keep it consistent with [data-model.md](../data-model.md) — that file is the canonical schema, CLAUDE.md is the convention summary.
