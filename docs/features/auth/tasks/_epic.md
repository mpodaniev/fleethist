# Epic — auth

> **Spec:** [spec.md](../spec.md) · **Design:** [sad.md](../sad.md) · **ADRs:** [adr/](../adr/)

## Goal

Реалізувати автентифікацію через Google OAuth (Supabase Auth) для захисту особистих записів кожного Owner від несанкціонованого доступу. Після шиппінгу: Visitor отримує доступ тільки до сторінки входу; Owner входить через Google, отримує стійку сесію (HttpOnly cookie) і після закриття/відкриття браузера не бачить повторного запиту на вхід.

## Scope

- **In:** Supabase SSR client helpers, Next.js middleware (session validation + redirect), OAuth callback route, sign-out route, sign-in page (UI), protected vehicles page (shell), integration tests для всіх auth-flows.
- **Out:** Email + password auth (spec §3), управління профілем, спільний доступ, 2FA.

## Task map

```mermaid
flowchart LR
    T1[T1 infra: Supabase clients] --> T2[T2 app: middleware]
    T1 --> T3[T3 ports: OAuth callback]
    T1 --> T4[T4 ports: sign-out handler]
    T2 --> T6[T6 ui: protected page]
    T3 --> T5[T5 ui: sign-in page]
    T3 --> T8[T8 tests: auth flows]
    T4 --> T6
    T5 --> T6
    T6 --> T7[T7 tests: middleware flows]
    T6 --> T8
```

## Tasks

Статус: [tracker.md](./tracker.md) · Машинний контракт: [tasks.json](../tasks.json).

| # | Task | Layer | Blocked by | DoD (short) |
|---|---|---|---|---|
| T1 | Set up Supabase SSR client factory functions | infra | — | `createServerClient` і `createBrowserClient` імпортуються без помилок; env vars задокументовані |
| T2 | Implement Next.js middleware — session validation and redirect | app | T1 | Unauthenticated GET `/vehicles` → 302 `/sign-in?returnTo=…`; authenticated GET `/sign-in` → 302 `/vehicles` |
| T3 | Implement OAuth callback route handler | ports | T1 | Успішний code exchange встановлює cookie і редиректить на returnTo; помилка → `/sign-in?error=oauth_failed` |
| T4 | Implement sign-out route handler | ports | T1 | POST `/auth/sign-out` очищає cookie і редиректить на `/sign-in`; Google-авторизація не відкликається |
| T5 | Build sign-in page UI | ui | T3 | Кнопка «Sign in with Google» ініціює OAuth flow; відображаються стани error і session_ended |
| T6 | Build protected vehicles page shell | ui | T2, T4, T5 | Сторінка доступна тільки з валідною сесією; кнопка sign-out надсилає POST `/auth/sign-out` |
| T7 | Integration tests — middleware redirect flows | tests | T6 | AC-03, AC-06 (notice), AC-07 проходять в тестовому оточенні |
| T8 | Integration tests — OAuth callback and sign-out flows | tests | T3, T6 | AC-01, AC-02, AC-04, AC-05 і NFR session rotation проходять в тестовому оточенні |

## Risks / Hard rules

- **Session fixation (spec §6.1, sad §11):** `exchangeCodeForSession()` має видавати новий token при кожному callback — перевіряється в T8.
- **Не розкривати дані Visitor (spec §6.1 AC-03):** middleware редиректить до рендерингу; 0 даних в відповіді — перевіряється в T7.
- **HttpOnly cookie (ADR-0001):** ніколи не зберігати session token в localStorage — порушення цього правила є блокером review.
- **Latency p95 middleware ≤ 50 ms (spec §6 NFR):** middleware працює на Edge Runtime (sad §7) — не додавати важкі синхронні операції.
