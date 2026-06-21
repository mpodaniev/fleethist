# Epic — vehicles

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **Data model:** [data-model.md](../data-model.md) · **API:** [openapi.yaml](../contracts/openapi.yaml) · **ADRs:** [adr/](../adr/)

## Goal

Deliver Owner-scoped CRUD over a personal fleet of Vehicles (name + recognized type + optional note) — create, list, edit, delete — with every operation hard-scoped to the calling Owner. This is the first feature in `fleethist` to read and write Owner-scoped data and closes the data-isolation boundary deferred from `auth` (its AC-01). Ties to [spec §2 Goals](../spec.md#2-goals).

## Scope

- **In:** the `vehicles` table + RLS (migration), the recognized-type set + validation (domain), an Owner-scoped data-access helper (infra), the collection/item Route Handlers (ports), the list/form/delete-confirm UI (web-frontend), the cross-Owner isolation integration test, and the CLAUDE.md data-model update.
- **Out:** maintenance events (separate `events` feature), rich attributes (brand/model/year/mileage/photos), sharing/transfer, bulk import-export, name uniqueness — per [spec §3](../spec.md#3-non-goals).

## Task map

```mermaid
flowchart LR
    T1[T1 migration] --> T4[T4 infra]
    T2[T2 domain types] --> T3[T3 domain validation]
    T2 --> T4
    T2 --> T8[T8 ui form]
    T3 --> T5[T5 ports collection]
    T3 --> T6[T6 ports item]
    T4 --> T5
    T4 --> T6
    T4 --> T7[T7 ui list page]
    T5 --> T8
    T5 --> T10[T10 isolation test]
    T6 --> T8
    T6 --> T9[T9 ui delete confirm]
    T6 --> T10
    T1 --> T11[T11 docs]
```

## Tasks

See [tracker.md](./tracker.md) for status. Machine contract: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | Create vehicles table + RLS + recency index | migration | — | Staged migration promotes, applies/reverts; table + index + 4 RLS policies exist |
| T2 | Recognized vehicle type set + Vehicle DTO | domain | — | 7 canonical codes + DTO match openapi; unit test on the set |
| T3 | Vehicle input validation | domain | T2 | Name/type/note rules unit-tested; coded errors emitted |
| T4 | Owner-scoped data-access helper | infra | T1, T2 | list/create/update/delete carry explicit user_id filter; list ordered DESC |
| T5 | Collection Route Handler (GET/POST) | ports | T3, T4 | 200 list envelope, 201 create / 400 / 401 per openapi |
| T6 | Item Route Handler (PATCH/DELETE) | ports | T3, T4 | 200/204, 400 invalid, 404 missing-or-other-Owner indistinguishable |
| T7 | Vehicles list page + empty state | ui | T4 | Lists name+type recency-first w/ actions; empty-state invite |
| T8 | Create/edit vehicle form | ui | T2, T5, T6 | Mantine form posts POST/PATCH, surfaces coded errors, refreshes |
| T9 | Delete-confirmation safeguard | ui | T6 | Explicit confirm before DELETE; dismiss keeps the Vehicle |
| T10 | Cross-Owner isolation integration test | tests | T5, T6 | Owner B cannot read/edit/delete Owner A's Vehicle; closes auth AC-01 |
| T11 | Update CLAUDE.md data model | docs | T1 | 7 types + notes + created_at supersede legacy 3-type block |

## Risks / Hard rules

- **Data isolation is the spine** ([ADR-0002](../adr/0002-enforce-owner-isolation-with-rls-and-explicit-filter.md), [sad §11](../sad.md#11-risks-and-technical-debt)): every read/write carries BOTH the RLS policy (T1) and the explicit `user_id` filter (T4) — never one without the other. Cross-Owner access returns 404, never a leak ([AC-08](../spec.md#5-acceptance-criteria)).
- **Business logic lives in Route Handlers** ([ADR-0001](../adr/0001-use-route-handlers-for-vehicle-crud.md)): UI components are UI-only (the list page may share the server-side data-access helper for reads; all mutations go through the API).
- **Recognized-type set is validated in app logic** — no DB enum/CHECK; the set stays extensible without a migration ([data-model.md](../data-model.md)).
- **Soft create rate limit (429) is reserved but its concrete window/limit is still DEFERRED** ([spec §8](../spec.md#8-open-questions), [openapi 429](../contracts/openapi.yaml)) — see handoff; T5 reserves the response shape, the value is a follow-up decision.
