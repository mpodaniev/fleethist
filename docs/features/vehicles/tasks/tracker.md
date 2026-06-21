# Tracker — vehicles

> Status of every task in the epic. `implement` updates `done` as it commits each task.
> States: `todo` · `in_progress` · `blocked` · `review` · `done`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status |
|---|---|---|---|---|---|---|
| T1 | Create vehicles table + RLS + recency index | migration | Mykhailo Podaniev | S | — | done |
| T2 | Recognized vehicle type set + Vehicle DTO | domain | Mykhailo Podaniev | S | — | done |
| T3 | Vehicle input validation | domain | Mykhailo Podaniev | M | T2 | done |
| T4 | Owner-scoped data-access helper | infra | Mykhailo Podaniev | M | T1, T2 | done |
| T5 | Collection Route Handler (GET/POST) | ports | Mykhailo Podaniev | M | T3, T4 | done |
| T6 | Item Route Handler (PATCH/DELETE) | ports | Mykhailo Podaniev | M | T3, T4 | done |
| T7 | Vehicles list page + empty state | ui | Mykhailo Podaniev | M | T4 | done |
| T8 | Create/edit vehicle form | ui | Mykhailo Podaniev | M | T2, T5, T6 | done |
| T9 | Delete-confirmation safeguard | ui | Mykhailo Podaniev | S | T6 | done |
| T10 | Cross-Owner isolation integration test | tests | Mykhailo Podaniev | M | T5, T6 | done (integration NON-red — no DB) |
| T11 | Update CLAUDE.md data model | docs | Mykhailo Podaniev | S | T1 | done |

**Total:** 11 tasks, ~6–7 person-days.
