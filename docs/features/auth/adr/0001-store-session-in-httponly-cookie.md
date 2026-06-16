---
status: Accepted
owner: "Mykhailo Podaniev"
reviewers: ["Mykhailo Podaniev"]
updated_at: "2026-06-16"
feature_size: "M"
---

# 0001 — Store session tokens in HttpOnly cookie

- **Status:** Accepted
- **Date:** 2026-06-16
- **Deciders:** Mykhailo Podaniev

## Context

fleethist використовує Supabase Auth для управління сесіями. Після успішного OAuth flow Supabase видає access token + refresh token, які потрібно зберігати на клієнті між запитами.

## Decision drivers

- Захист від XSS-атак: токени не мають бути доступні через `document.cookie` або JavaScript
- Next.js App Router з Server Components потребує доступу до токенів на сервері (для SSR і middleware)
- Supabase JS SDK v2 має готовий `@supabase/ssr` helper з cookie-based storage

## Considered options

1. **HttpOnly cookie** — браузер автоматично надсилає з кожним запитом; JavaScript не може прочитати; працює в SSR і middleware.
2. **localStorage** — доступний тільки в браузері; JavaScript може прочитати → вразливий до XSS; не працює в Server Components і middleware.

## Decision outcome

**Chosen:** Option 1 — HttpOnly cookie. Єдиний варіант, що одночасно захищає від XSS і працює з Next.js SSR + middleware. `@supabase/ssr` реалізує це з мінімальним boilerplate.

## Consequences

**Positive**
- Токени недоступні для JavaScript → захист від XSS
- Працює в middleware.ts (Edge Runtime) та Server Components без додаткового коду

**Negative**
- Потребує CSRF-захисту (вирішується через SameSite=Lax cookie attribute, що Supabase встановлює за замовчуванням)

**Neutral**
- Зміна на localStorage пізніше потребує переписати всі місця де читається сесія (middleware + всі server-side запити)

## Links

- Spec: [[../spec.md]]
- SAD: [[../sad.md]] §4
