---
id: T6
title: "Build protected vehicles page shell"
layer: "ui"
deps: ["T2", "T4", "T5"]
acs: ["AC-01", "AC-04", "AC-05"]
files_hint: ["src/app/(protected)/vehicles/page.tsx", "src/app/(protected)/layout.tsx"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T6 — Build protected vehicles page shell

## Why

Цільова сторінка після успішного sign-in ([spec §5 AC-01](../spec.md)) і точка відновлення сесії ([AC-04](../spec.md)). Містить sign-out trigger (AC-05). Захист від Visitor гарантується middleware (T2) — сторінка сама перевірку сесії не робить ([ADR-0002](../adr/0002-validate-session-in-nextjs-middleware.md)).

## What

**`src/app/(protected)/layout.tsx`** — layout з header:
- Назва застосунку (Mantine `Title`) ліворуч
- Ім'я / email Owner (з `supabase.auth.getUser()`) і кнопка «Вийти» праворуч
- Кнопка «Вийти» — Client Component, надсилає POST на `/auth/sign-out` через `fetch` або form action

**`src/app/(protected)/vehicles/page.tsx`** — Server Component, shell:
- Отримати поточного user через `createServerClient()` ([T1])
- Показати placeholder «Мої транспортні засоби» (Mantine `Title`) + «Список транспортних засобів з'явиться тут» (Mantine `Text`) — повноцінний список буде реалізований в окремому epic
- Сторінка не робить жодних запитів до таблиці `vehicles` (це наступний epic)

Reuses: Mantine `AppShell`, `Title`, `Text`, `Button`, `Group`, `Stack` — нових компонентів не потрібно.

## Definition of Done

- [ ] GET `/vehicles` з валідною сесією → рендерить сторінку з ім'ям Owner і placeholder (AC-01, AC-04)
- [ ] GET `/vehicles` без сесії → middleware робить redirect до `/sign-in` (перевірено в T7, не тут)
- [ ] Клік «Вийти» → POST `/auth/sign-out` → redirect до `/sign-in` (AC-05)
- [ ] Ім'я / email Owner відображається в header (підтверджує що сесія прочитана коректно)
- [ ] `npm run lint` і `npm run build` проходять

## Notes

- `(protected)` route group: middleware (T2) захищає всі маршрути в цій групі автоматично — сторінка не дублює перевірку сесії.
- Якщо `getUser()` повертає `null` в Server Component (race condition або edge case) → не crash, просто не показувати ім'я. Middleware не пропустить Visitor.
- POST sign-out можна реалізувати через Next.js Server Action або через клієнтський `fetch` — обидва варіанти коректні; простіший — `fetch`.
