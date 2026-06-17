# Tracker — auth

> Статус кожної задачі епіку. `implement` оновлює `done` після кожного коміту.
> Стани: `todo` · `in_progress` · `blocked` · `review` · `done`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status |
|---|---|---|---|---|---|---|
| T1 | Set up Supabase SSR client factory functions | infra | Mykhailo Podaniev | S | — | done |
| T2 | Implement Next.js middleware — session validation and redirect | app | Mykhailo Podaniev | M | T1 | done |
| T3 | Implement OAuth callback route handler | ports | Mykhailo Podaniev | S | T1 | done |
| T4 | Implement sign-out route handler | ports | Mykhailo Podaniev | S | T1 | done |
| T5 | Build sign-in page UI | ui | Mykhailo Podaniev | M | T3 | done |
| T6 | Build protected vehicles page shell | ui | Mykhailo Podaniev | M | T2, T4, T5 | done |
| T7 | Integration tests — middleware redirect flows | tests | Mykhailo Podaniev | M | T6 | done |
| T8 | Integration tests — OAuth callback and sign-out flows | tests | Mykhailo Podaniev | M | T3, T6 | done |

**Total:** 8 tasks, ~3–4 person-days.
