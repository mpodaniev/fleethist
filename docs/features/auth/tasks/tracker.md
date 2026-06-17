# Tracker — auth

> Статус кожної задачі епіку. `implement` оновлює `done` після кожного коміту.
> Стани: `todo` · `in_progress` · `blocked` · `review` · `done`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status |
|---|---|---|---|---|---|---|
| T1 | Set up Supabase SSR client factory functions | infra | Mykhailo Podaniev | S | — | todo |
| T2 | Implement Next.js middleware — session validation and redirect | app | Mykhailo Podaniev | M | T1 | todo |
| T3 | Implement OAuth callback route handler | ports | Mykhailo Podaniev | S | T1 | todo |
| T4 | Implement sign-out route handler | ports | Mykhailo Podaniev | S | T1 | todo |
| T5 | Build sign-in page UI | ui | Mykhailo Podaniev | M | T3 | todo |
| T6 | Build protected vehicles page shell | ui | Mykhailo Podaniev | M | T2, T4, T5 | todo |
| T7 | Integration tests — middleware redirect flows | tests | Mykhailo Podaniev | M | T6 | todo |
| T8 | Integration tests — OAuth callback and sign-out flows | tests | Mykhailo Podaniev | M | T3, T6 | todo |

**Total:** 8 tasks, ~3–4 person-days.
