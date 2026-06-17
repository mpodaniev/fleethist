---
id: T5
title: "Build sign-in page UI"
layer: "ui"
deps: ["T3"]
acs: ["AC-01", "AC-02", "AC-06"]
files_hint: ["src/app/(auth)/sign-in/page.tsx", "src/app/(auth)/layout.tsx"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T5 — Build sign-in page UI

## Why

Публічна точка входу для Visitor. Ініціює Google OAuth flow, відображає повідомлення про помилки (AC-02) і повідомлення про завершення сесії (AC-06). Посилається на [spec §5 AC-01](../spec.md), [AC-02](../spec.md), [AC-06](../spec.md) та [sad §5](../sad.md).

## What

**`src/app/(auth)/layout.tsx`** — мінімальний публічний layout (без header/nav, центрування контенту).

**`src/app/(auth)/sign-in/page.tsx`** — Server Component:
1. Зчитати `searchParams.error` і `searchParams.notice` з props.
2. Якщо `error=oauth_failed` → показати Mantine `Alert` (колір `red`): «Вхід не вдався. Спробуйте ще раз.»
3. Якщо `notice=session_ended` → показати Mantine `Alert` (колір `yellow`): «Сесія завершилась. Увійдіть знову.»
4. Кнопка «Увійти через Google» (Mantine `Button`, розмір `lg`) → Client Component, викликає `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/auth/callback' } })`. `returnTo` передається через `state` або через `redirectTo` query — узгодити з T3.
5. Логотип/назва застосунку над кнопкою (Mantine `Title`).

Reuses: Mantine `Button`, `Alert`, `Title`, `Stack`, `Center`, `Paper` — нових компонентів не потрібно.

## Definition of Done

- [ ] Кнопка «Увійти через Google» ініціює OAuth redirect (перевірено вручну або в E2E тесті)
- [ ] При `?error=oauth_failed` — відображається red Alert (AC-02)
- [ ] При `?notice=session_ended` — відображається yellow Alert (AC-06)
- [ ] Без параметрів — тільки кнопка (clean state)
- [ ] Сторінка не рендерить жодних даних Owner (AC-03 не порушується)
- [ ] `npm run lint` і `npm run build` проходять

## Notes

- Sign-in сторінка — `(auth)` route group (публічна); middleware matcher не має редиректити `/sign-in` для неавтентифікованих (виключити з protected matcher або обробляти в T2 явно).
- `signInWithOAuth` потребує `createBrowserClient` з T1 — sign-in кнопка є Client Component.
- Передача `returnTo` в OAuth state: Supabase дозволяє `options.queryParams` або `options.scopes` — або простіше зберегти `returnTo` в sessionStorage до redirect і відновити в T3. Обрати підхід в T3 і узгодити тут.
