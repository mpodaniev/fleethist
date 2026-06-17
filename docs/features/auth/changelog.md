# Changelog — auth

## auth — Google OAuth authentication with persistent sessions

**What:** Власники транспортних засобів тепер можуть входити у fleethist через Google-акаунт. Неавтентифіковані відвідувачі перенаправляються на сторінку входу і не бачать жодних даних. Після входу сесія зберігається між відвідуваннями (на тому самому браузері/пристрої) до явного виходу.

**Why:** Без автентифікації будь-хто, хто знає URL, міг читати або змінювати чужі записи. Замість власного управління паролями обрано делегацію ідентичності через Google OAuth — один клік на consent-скрін замість реєстрації. Деталі: [spec](./spec.md) §1–2. Ключові рішення: [ADR-0001](./adr/0001-store-session-in-httponly-cookie.md) (HttpOnly cookie замість localStorage), [ADR-0002](./adr/0002-validate-session-in-nextjs-middleware.md) (валідація сесії у Next.js middleware).

**How to use:**
1. Відкрити `/sign-in` — побачите кнопку «Sign in with Google».
2. Після Google consent потрапляєте на `/vehicles` (або на сторінку, з якої вас перенаправили).
3. Для виходу — POST `/api/auth/sign-out`.
4. Захищені маршрути: всі шляхи крім `/sign-in` та статичних ресурсів.

**Operational notes:**
- Migration: немає — `auth.users` таблиця керується Supabase Auth, нових міграцій не додано.
- Feature flag / config: потрібні змінні середовища `NEXT_PUBLIC_SUPABASE_URL` і `NEXT_PUBLIC_SUPABASE_ANON_KEY`; Google OAuth provider має бути увімкнений у Supabase Dashboard.
- Rollback: прибрати `feat/auth` зміни; захищені маршрути стануть публічними знову.

**Acceptance criteria delivered:** AC-01 (Google OAuth happy path), AC-02 (OAuth error → sign-in), AC-03 (unauth redirect), AC-04 (session persist), AC-05 (sign-out), AC-06 (expired session → returnTo + identity check), AC-07 (authed user bypass sign-in).
