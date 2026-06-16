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

Архітектурний стиль — layered з Next.js App Router як точкою входу. Маршрути поділені на `(auth)` group (публічні) і `(protected)` group (вимагають сесії). Вся перевірка сесії відбувається в `middleware.ts` до рендерингу.

**Структура модуля:**

```
src/
├── middleware.ts                      — перевірка сесії, редирект Visitor → sign-in (Edge Runtime)
├── app/
│   ├── (auth)/
│   │   ├── sign-in/page.tsx           — сторінка входу (кнопка Google)
│   │   ├── auth/callback/route.ts     — OAuth callback: обмін code на session + встановлення cookie
│   │   └── auth/sign-out/route.ts     — sign-out: видалення session cookie + редирект на sign-in
│   ├── (protected)/
│   │   └── vehicles/page.tsx          — список ТЗ Owner (захищено middleware)
│   └── api/
│       └── ...                        — data API routes (також захищені middleware)
└── lib/
    └── supabase/
        ├── server.ts                  — createServerClient (Server Components + API routes)
        └── client.ts                  — createBrowserClient (Client Components)
```

**C4 Container (L2):**

```mermaid
C4Container
    title auth — Containers

    Person(owner, "Owner")
    Person(visitor, "Visitor")

    Container_Boundary(fleethist, "fleethist (Next.js on Vercel)") {
        Container(middleware, "Middleware", "Next.js Edge Runtime", "Перевіряє session cookie; редиректить Visitor на sign-in")
        Container(web, "Web Frontend", "Next.js App Router + React + Mantine", "Sign-in сторінка та захищені сторінки")
        Container(callback, "Auth Callback", "Next.js Route Handler", "Обмінює OAuth code на session tokens; встановлює cookie")
        Container(api, "API Routes", "Next.js Route Handlers", "CRUD даних; читає Owner identity з сесії")
    }

    System_Ext(google, "Google OAuth", "Видає identity tokens")
    System_Ext(supabase_auth, "Supabase Auth", "Видає та перевіряє session tokens")
    ContainerDb(supabase_db, "Supabase PostgreSQL", "PostgreSQL (managed)", "vehicles + events")

    Rel(owner, web, "Відкриває застосунок, натискає Sign in", "HTTPS")
    Rel(visitor, middleware, "Запитує захищену сторінку", "HTTPS")
    Rel(middleware, supabase_auth, "Перевіряє session token", "HTTPS")
    Rel(middleware, web, "Пропускає або редиректить", "internal")
    Rel(web, google, "Ініціює OAuth flow", "OAuth 2.0 redirect")
    Rel(google, callback, "Повертає auth code", "HTTPS redirect")
    Rel(callback, supabase_auth, "Обмінює code на session tokens", "HTTPS")
    Rel(callback, web, "Редиректить Owner на returnTo URL", "HTTP redirect")
    Rel(web, api, "Запитує дані ТЗ", "JSON/HTTPS")
    Rel(api, supabase_db, "Читає/пише записи", "HTTPS")
```

## 6. Runtime view

**Critical flow 1: Sign in with Google (happy path)**

```mermaid
sequenceDiagram
    actor Owner
    participant Middleware
    participant Web as Web Frontend
    participant Callback as Auth Callback
    participant SupabaseAuth as Supabase Auth
    participant Google

    Owner->>Middleware: GET /vehicles (без сесії)
    Middleware->>Web: redirect /sign-in?returnTo=/vehicles
    Owner->>Web: натискає "Sign in with Google"
    Web->>Google: OAuth redirect (PKCE flow)
    Owner->>Google: підтверджує consent screen
    Google->>Callback: GET /auth/callback?code=...
    Callback->>SupabaseAuth: обмін code на session tokens
    SupabaseAuth-->>Callback: access_token + refresh_token
    Callback-->>Owner: redirect /vehicles (встановлює session cookie)
    Owner->>Middleware: GET /vehicles (з session cookie)
    Middleware->>SupabaseAuth: перевірка session token
    SupabaseAuth-->>Middleware: сесія валідна
    Middleware->>Web: пропускає запит
    Web-->>Owner: список ТЗ
```

**Critical flow 2: Sign out (AC-05)**

```mermaid
sequenceDiagram
    actor Owner
    participant Web as Web Frontend
    participant SignOut as Auth Sign-out
    participant SupabaseAuth as Supabase Auth

    Owner->>Web: натискає "Sign out"
    Web->>SignOut: POST /auth/sign-out
    SignOut->>SupabaseAuth: завершення сесії
    SupabaseAuth-->>SignOut: ok
    SignOut-->>Owner: redirect /sign-in (видаляє session cookie)
```

**Critical flow 3: Зовнішня інвалідація сесії (AC-06)**

```mermaid
sequenceDiagram
    actor Owner
    participant Middleware
    participant Web as Web Frontend
    participant SupabaseAuth as Supabase Auth

    Owner->>Middleware: GET /vehicles (застаріла сесія)
    Middleware->>SupabaseAuth: перевірка session token
    SupabaseAuth-->>Middleware: сесія невалідна (відкликана зовні)
    Middleware->>Web: redirect /sign-in?returnTo=/vehicles&notice=session_ended
    Web-->>Owner: сторінка sign-in з повідомленням про завершення сесії
    Owner->>Web: входить знову через Google (той самий акаунт)
    Web-->>Owner: redirect на збережений returnTo URL
    Note over Owner,Web: якщо інший Google-акаунт — returnTo відкидається,<br/>Owner отримує /vehicles свого акаунту
```

## 7. Deployment view

fleethist деплоїться як єдиний Next.js застосунок на Vercel (serverless functions). Middleware виконується на Vercel Edge Runtime (низька затримка перевірки сесії). Supabase Auth і PostgreSQL — managed services (Supabase cloud). Масштабування — автоматично через Vercel.

**Monitoring:**
- Vercel request logs — p95 latency OAuth callback і middleware
- Supabase Auth logs — OAuth error rate
- Алерт: OAuth error rate > 2% → перевірити Google OAuth конфігурацію

**Scaling thresholds:**
- MVP: один Vercel project, один Supabase project
- Масштабування не потребує ручного втручання (serverless)

## 8. Crosscutting concepts

| Concept | Convention | Where defined |
|---|---|---|
| Authentication | Supabase Auth session в HttpOnly cookie; перевірка в `middleware.ts` | §4, ADR-0001, ADR-0002 |
| Session rotation | Новий токен при кожному sign-in (включно з повторною авторизацією після AC-06); токен не змінюється при пасивному відновленні сесії (AC-04) | spec §6 NFR |
| Error handling | OAuth помилки → sign-in сторінка з повідомленням; API помилки → JSON `{error: string}` | §4 |
| Logging | Vercel request logs (server-side); Supabase Auth logs для OAuth errors | §7 |
| ID strategy | UUID (`gen_random_uuid()`) через Supabase | CLAUDE.md data model |
| Internationalisation | N/A — один інтерфейс | — |
| Observability | Vercel metrics (p95 latency); Supabase Auth dashboard | §7 |
| Events | N/A — синхронний request/response в MVP | — |

## 9. Architecture decisions

| # | Title | Status | Section |
|---|---|---|---|
| 0001 | Store session tokens in HttpOnly cookie | Accepted | §4 |
| 0002 | Validate session in Next.js middleware | Accepted | §4 |

ADR файли: `docs/features/auth/adr/`

## 10. Quality requirements

**QG-1. Конфіденційність**
- **When:** Visitor (без активної сесії) відкриває будь-який захищений URL
- **Then:** Система редиректить на sign-in; жодні дані Owner і сам факт їх існування не розкриваються
- **How verify:** Integration test: unauthenticated GET `/api/vehicles` → redirect 302 на `/sign-in` (без 200 з даними)

**QG-2. Latency OAuth callback**
- **When:** Owner завершує Google consent flow
- **Then:** Обробка OAuth callback завершується за p95 ≤ 500 ms (без часу самого Google)
- **How verify:** Server-side request log у Vercel; p95 вимірюється по логах в production

**QG-3. Latency session validation**
- **When:** Owner з активною сесією переходить на захищену сторінку
- **Then:** Перевірка сесії в middleware завершується за p95 ≤ 50 ms
- **How verify:** Middleware timing logs у Vercel; p95 вимірюється по логах in production

**QG-4. Availability**
- **When:** Owner намагається увійти в будь-який момент часу
- **Then:** Процес входу через Google OAuth доступний ≥ 99.5% часу; збої на боці Google не враховуються та логуються окремо
- **How verify:** Monthly uptime window з Vercel + Supabase Auth dashboards; Google OAuth unavailability tracked окремо

## 11. Risks and technical debt

| Risk / debt | Severity | Mitigation | Owner |
|---|---|---|---|
| Google OAuth недоступний — всі sign-in заблоковані | Medium | Sign-in сторінка показує "вхід тимчасово недоступний"; in-app fallback не в MVP | Mykhailo Podaniev |
| Сесія на втраченому або спільному пристрої — Owner не може відкликати її дистанційно | Medium | Явний sign-out; прийнятий ризик для MVP — remote session revocation в v2 | Mykhailo Podaniev |
| Session fixation при OAuth callback: новий токен має видаватись після кожного успішного callback | Low | `@supabase/ssr` `exchangeCodeForSession()` завжди видає новий токен; integration test перевіряє | Mykhailo Podaniev |

**Accepted debt (прийнятий у v1, план на v2):**
- Email + password auth відкладено до v2; тільки Google OAuth у MVP
- Відсутній інструмент для дистанційного відкликання сесії власником

## 12. Glossary

| Term | Meaning |
|---|---|
| Owner | Автентифікована особа з Google-акаунтом; має ізольований простір даних |
| Visitor | Неавтентифікована особа; не має доступу до жодних записів |
| Session | Прив'язана до часу ідентифікація, що зберігається як HttpOnly cookie (Supabase access_token + refresh_token) |
| OAuth Callback | Маршрут `/auth/callback`, що обмінює Google authorization code на Supabase session |
| PKCE | Proof Key for Code Exchange — OAuth розширення, що запобігає перехопленню authorization code |
| returnTo | URL-параметр, що зберігає адресу захищеної сторінки при редиректі на sign-in; використовується для повернення після авторизації |
