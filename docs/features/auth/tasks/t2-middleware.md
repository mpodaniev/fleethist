---
id: T2
title: "Implement Next.js middleware — session validation and redirect"
layer: "app"
deps: ["T1"]
acs: ["AC-03", "AC-06", "AC-07"]
files_hint: ["src/middleware.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T2 — Implement Next.js middleware — session validation and redirect

## Why

Єдина централізована точка перевірки сесії для всіх захищених маршрутів. Рішення закріплено в [ADR-0002](../adr/0002-validate-session-in-nextjs-middleware.md); покриває [spec §5 AC-03](../spec.md), [AC-06](../spec.md), [AC-07](../spec.md) і NFR latency ≤ 50 ms ([spec §6](../spec.md)).

## What

`src/middleware.ts` з наступною логікою:

1. **Matcher config** — перехоплює всі маршрути окрім `/_next/static`, `/_next/image`, `/favicon.ico`, `/auth/*` (callback + sign-out). Sign-in сторінка (`/sign-in`) — навпаки, включена в matcher для обробки AC-07.
2. **Отримати сесію** — `createServerClient()` з [T1] з cookie-adapter для `NextRequest`/`NextResponse`; викликати `supabase.auth.getSession()`.
3. **Якщо сесія відсутня і маршрут захищений** → redirect на `/sign-in?returnTo=<request.url>`. Якщо Supabase повертає помилку `refresh_token_not_found` або аналогічну (зовнішня інвалідація) → redirect на `/sign-in?returnTo=<request.url>&notice=session_ended` (AC-06).
4. **Якщо сесія валідна і маршрут = `/sign-in`** → redirect на `/vehicles` (AC-07).
5. **Інакше** → `NextResponse.next()` з оновленими cookie headers (Supabase SSR може оновити access token через refresh).

## Definition of Done

- [ ] Unauthenticated GET `/vehicles` → 302 до `/sign-in?returnTo=%2Fvehicles` (перевірити в integration test T7)
- [ ] Authenticated GET `/sign-in` → 302 до `/vehicles` (AC-07, T7)
- [ ] Externally-invalidated session → 302 з `notice=session_ended` в query (AC-06, T7)
- [ ] Статичні ресурси (`/_next/static/*`) не перехоплюються middleware
- [ ] `npm run lint` і `npm run build` проходять

## Notes

- Edge Runtime: `createServerClient` з `@supabase/ssr` підтримує Edge — використовувати `NextRequest.cookies.get/set` API. Не імпортувати `next/headers` — він недоступний на Edge.
- NFR latency p95 ≤ 50 ms ([spec §6](../spec.md)): `getSession()` читає cookie локально без мережевого запиту, якщо access token ще валідний — це норма. Але якщо токен протермінований — буде refresh-запит до Supabase Auth. Логувати час виконання в Vercel для моніторингу.
- `returnTo` — повний URL (`request.url`), включно з query parameters ([sad §4](../sad.md)).
