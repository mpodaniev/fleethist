---
id: T1
title: "Set up Supabase SSR client factory functions"
layer: "infra"
deps: []
acs: ["AC-01", "AC-04"]
files_hint: ["src/lib/supabase/server.ts", "src/lib/supabase/client.ts"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T1 — Set up Supabase SSR client factory functions

## Why

Foundational piece для всіх auth-flows: middleware, callback, sign-out і Server Components потребують Supabase клієнтів з cookie-based storage. Випливає з [sad §5](../sad.md) (модульна структура `src/lib/supabase/`) та [ADR-0001](../adr/0001-store-session-in-httponly-cookie.md) (HttpOnly cookie замість localStorage).

## What

- **`src/lib/supabase/server.ts`** — `createServerClient()` через `@supabase/ssr`; читає/пише cookies через Next.js `cookies()` API; використовується в Server Components, API routes і `middleware.ts`.
- **`src/lib/supabase/client.ts`** — `createBrowserClient()` через `@supabase/ssr`; використовується тільки в Client Components (наприклад, кнопка sign-in, якщо вона є client component).
- Обидва файли читають `NEXT_PUBLIC_SUPABASE_URL` і `NEXT_PUBLIC_SUPABASE_ANON_KEY` з environment variables.
- Задокументувати required env vars у `.env.local.example`.

## Definition of Done

- [ ] `src/lib/supabase/server.ts` і `src/lib/supabase/client.ts` існують і компілюються без TypeScript-помилок
- [ ] `.env.local.example` містить `NEXT_PUBLIC_SUPABASE_URL` і `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Unit test: `createServerClient()` викликається без помилок в mock-середовищі (cookies mock)
- [ ] `npm run lint` і `npm run build` проходять

## Notes

- `@supabase/ssr` — правильний пакет (не `@supabase/auth-helpers-nextjs`, який deprecated); переконатися що він вже у `package.json`, інакше — задача для окремого PR.
- `createServerClient` у `middleware.ts` потребує спеціального cookie-handler для Edge Runtime — повторне використання того ж `server.ts` через lazy import або окремий helper. Деталі — в T2.
