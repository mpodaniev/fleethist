---
id: T7
title: "Integration tests — middleware redirect flows"
layer: "tests"
deps: ["T6"]
acs: ["AC-03", "AC-06", "AC-07"]
files_hint: ["src/__tests__/auth/middleware.test.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T7 — Integration tests — middleware redirect flows

## Why

Middleware — єдина точка захисту всіх маршрутів ([ADR-0002](../adr/0002-validate-session-in-nextjs-middleware.md)). Автоматизовані тести гарантують, що Visitor не отримує доступ до даних Owner і що redirect flows з [spec §5 AC-03](../spec.md), [AC-06](../spec.md), [AC-07](../spec.md) коректні після будь-яких змін middleware.

## What

`src/__tests__/auth/middleware.test.ts` (або аналогічний шлях відповідно до конвенцій проекту):

1. **AC-03:** Unauthenticated GET `/vehicles` → відповідь має статус 302 і `Location` header `= /sign-in?returnTo=%2Fvehicles` (або URI-encoded повний URL). Тіло відповіді не містить жодних даних Owner.
2. **AC-03 (enumeration):** Unauthenticated GET `/api/vehicles` → 302 до `/sign-in` (не 404 або 200 зі списком).
3. **AC-07:** Authenticated GET `/sign-in` → 302 до `/vehicles`.
4. **AC-06 (external invalidation):** GET `/vehicles` з refresh token, який Supabase відхиляє → 302 до `/sign-in?returnTo=…&notice=session_ended`.
5. **Smoke (не auth):** GET `/_next/static/…` → middleware не перехоплює (відповідь проходить через).

Тести мокують Supabase Auth (`getSession()`) для контролю валідності сесії.

## Definition of Done

- [ ] Усі 5 сценаріїв мають зелені тести
- [ ] Тест AC-03 підтверджує що тіло відповіді пусте (0 байт даних Owner)
- [ ] `npm test` проходить; `npm run lint` чистий

## Notes

- Next.js middleware тестується через `next-test-api-route-handler` або через `@edge-runtime/jest-environment` — обрати відповідно до наявних dev-залежностей проекту.
- Мокування Supabase: `jest.mock('@/lib/supabase/server', ...)` з повертаним `getSession()` → `{ data: { session: null }, error: null }` для unauthenticated і `{ data: { session: mockSession }, error: null }` для authenticated.
