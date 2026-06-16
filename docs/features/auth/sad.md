---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Mykhailo Podaniev"]
updated_at: "2026-06-16"
feature_size: "M"
target_surfaces: ["web-frontend", "backend-service"]
---

# Software Architecture Document — auth

<!-- brownfield: N/A — greenfield repo -->

## 1. Introduction and goals

**Intent.** `fleethist` — веб-застосунок для ведення особистої історії обслуговування транспортних засобів. Для захисту записів кожного Owner від несанкціонованого доступу застосунок вимагає підтвердження особи до відображення або прийняття будь-яких даних. Обрана стратегія — делегування ідентифікації Google через OAuth, що усуває потребу у власному password management і дає Visitor єдину безбар'єрну точку входу.

**Top-3 quality goals:**

1. **Конфіденційність** — записи Owner невидимі для Visitor та для інших Owner; дані повністю ізольовані на рівні user_id.
2. **Доступність** — процес входу через Google OAuth доступний ≥99.5% часу (збої на боці Google не враховуються).
3. **Стабільність сесії** — сесія Owner зберігається між перезапусками браузера на тому ж пристрої; неочікувані переривання ≤1% активних сесій.


## 2. Constraints

**Technical.**
- TypeScript + Next.js 14 (App Router)
- Mantine v7 (UI-компоненти)
- PostgreSQL через Supabase (managed)
- Supabase Auth + Supabase JS SDK v2
- Деплой на Vercel (serverless)

**Organisational.**
- Один розробник (Mykhailo Podaniev)
- MVP без фіксованого дедлайну

**Conventions.**
- API-маршрути у `src/app/api/`; React-компоненти у `src/app/`
- UUID (`gen_random_uuid()`) для ID сутностей
- Middleware у `src/middleware.ts` (Next.js App Router convention)

**Regulatory / external.**
- Персональні дані: Google email + display name (read-only, тільки для ідентифікації записів)
- Session token зберігається в HttpOnly cookie (не localStorage) — захист від XSS
- Дані класифікуються як Confidential (spec §6.1)

## 3. Context and scope

<!-- brownfield: N/A — greenfield repo -->

`fleethist` — веб-застосунок для відстеження особистої історії обслуговування транспортних засобів. Кожен Owner має ізольований простір даних, прив'язаний до Google-акаунту. Visitor не має доступу до жодних записів і не може підтвердити їх існування.

**External systems:**

| Actor / System | Тип | Взаємодія |
|---|---|---|
| Owner | Людина | Автентифікується через Google, переглядає й редагує свої записи |
| Visitor | Людина | Відкриває захищену сторінку; перенаправляється на sign-in |
| Google OAuth | Зовнішня система | Видає identity token для Owner |
| Supabase Auth | Зовнішня система | Видає й перевіряє session tokens; зберігає user records |
| Supabase PostgreSQL | Зовнішня БД | Зберігає vehicles + events |

**C4 Context (L1):**

```mermaid
C4Context
    title auth — System Context

    Person(owner, "Owner", "Authenticated person; accesses own vehicle records")
    Person(visitor, "Visitor", "Unauthenticated person; redirected to sign-in")

    System(fleethist, "fleethist", "Web app for vehicle maintenance history tracking")
    System_Ext(google, "Google OAuth", "Issues identity tokens for Owner sign-in")
    System_Ext(supabase_auth, "Supabase Auth", "Issues and validates session tokens")
    SystemDb(supabase_db, "Supabase PostgreSQL", "Stores vehicles and maintenance events")

    Rel(owner, fleethist, "Signs in, views and edits records", "HTTPS")
    Rel(visitor, fleethist, "Opens app; gets redirected", "HTTPS")
    Rel(fleethist, google, "Delegates identity verification", "OAuth 2.0 / HTTPS")
    Rel(fleethist, supabase_auth, "Creates and validates sessions", "HTTPS")
    Rel(fleethist, supabase_db, "Reads and writes vehicle data", "HTTPS")
```

## 4. Solution strategy

**Target surfaces:** `web-frontend` + `backend-service` — fullstack Next.js App Router (одне deployable: SSR-сторінки + API routes).

**Стратегічні рішення:**

1. **Делегування ідентифікації Google через Supabase Auth** — замість власного auth-бекенду використовуємо Google OAuth через Supabase Auth. Supabase видає JWT access token + refresh token, керує їх оновленням і зберігає user records. Це усуває password storage, reset-flow і email verification з MVP.

2. **HttpOnly cookie для зберігання сесії** — session tokens зберігаються в HttpOnly cookie (не localStorage). JavaScript не може прочитати cookie → захист від XSS-атак. Supabase SSR helper (`@supabase/ssr`) автоматично керує cookie і оновлює токени. → ADR-0001

3. **`middleware.ts` як єдина точка перевірки авторизації** — Next.js middleware перевіряє наявність валідної сесії на кожному запиті до захищених маршрутів (Edge Runtime, до рендерингу сторінки). Одна точка захисту — немає ризику забути перевірку на новій сторінці. → ADR-0002

4. **Post-login redirect зберігає повний URL** — при редиректі неавтентифікованого Visitor на sign-in зберігаємо повний URL (path + query parameters) у `returnTo` параметрі. Після успішного логіну Owner повертається на збережений URL. Простіша реалізація: беремо `request.url` цілком.

## 5. Building block view

<!-- TBD — populated during Socratic walk -->

## 6. Runtime view

<!-- TBD — populated during Socratic walk -->

## 7. Deployment view

<!-- TBD — populated during Socratic walk -->

## 8. Crosscutting concepts

<!-- TBD — populated during Socratic walk -->

## 9. Architecture decisions

<!-- TBD — auto-populated as ADRs spawn -->

## 10. Quality requirements

<!-- TBD — populated during Socratic walk -->

## 11. Risks and technical debt

<!-- TBD — populated during Socratic walk -->

## 12. Glossary

<!-- TBD — populated during Socratic walk -->
