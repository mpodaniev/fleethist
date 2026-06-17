---
id: T3
title: "Implement OAuth callback route handler"
layer: "ports"
deps: ["T1"]
acs: ["AC-01", "AC-02", "AC-06"]
files_hint: ["src/app/(auth)/auth/callback/route.ts"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T3 — Implement OAuth callback route handler

## Why

Google OAuth повертає `code` на цей маршрут після consent flow. Обмін code на session tokens і встановлення HttpOnly cookie — ключовий крок для [spec §5 AC-01](../spec.md). Помилка OAuth → відповідна відповідь (AC-02). Нова сесія при кожному callback — вимога NFR session fixation (spec §6.1, sad §11).

## What

`src/app/(auth)/auth/callback/route.ts` — Next.js Route Handler (GET):

1. Зчитати `code` і `returnTo` з `request.nextUrl.searchParams`.
2. Якщо `code` відсутній або Supabase повертає помилку → redirect на `/sign-in?error=oauth_failed`.
3. Викликати `supabase.auth.exchangeCodeForSession(code)` — [ADR-0001](../adr/0001-store-session-in-httponly-cookie.md): Supabase SSR автоматично встановлює HttpOnly cookie через cookie-adapter.
4. Перевірити `returnTo`: якщо є і є валідним відносним URL (не зовнішній домен — запобігти open redirect) → redirect на `returnTo`; інакше → redirect на `/vehicles`.

## Definition of Done

- [ ] Успішний `code` exchange → HttpOnly cookie встановлено, redirect на `returnTo` (або `/vehicles` якщо `returnTo` відсутній) (AC-01)
- [ ] Відсутній або невалідний `code` → redirect на `/sign-in?error=oauth_failed` (AC-02)
- [ ] `returnTo` з зовнішнім доменом → ігнорується, redirect на `/vehicles` (захист від open redirect, spec §6.1)
- [ ] Integration test (T8) підтверджує: новий session token після кожного callback (NFR session rotation)
- [ ] `npm run lint` і `npm run build` проходять

## Notes

- Валідація `returnTo`: перевіряти `new URL(returnTo, request.url).origin === request.headers.get('host')` або простіше — перевіряти що рядок починається з `/` і не містить `//`.
- `exchangeCodeForSession` з `@supabase/ssr` повертає `{ data, error }` — завжди перевіряти `error`.
