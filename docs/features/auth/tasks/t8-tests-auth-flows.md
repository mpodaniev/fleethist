---
id: T8
title: "Integration tests — OAuth callback and sign-out flows"
layer: "tests"
deps: ["T3", "T6"]
acs: ["AC-01", "AC-02", "AC-04", "AC-05"]
files_hint: ["src/__tests__/auth/callback.test.ts", "src/__tests__/auth/sign-out.test.ts"]
owner: "Mykhailo Podaniev"
estimate: "M"
status: "todo"
---

# T8 — Integration tests — OAuth callback and sign-out flows

## Why

OAuth callback і sign-out — критичні маршрути для безпеки: session fixation, cookie management, і правильний redirect. Покриває [spec §5 AC-01](../spec.md), [AC-02](../spec.md), [AC-04](../spec.md), [AC-05](../spec.md) і NFR session rotation (spec §6).

## What

**`src/__tests__/auth/callback.test.ts`:**

1. **AC-01 (happy path):** GET `/auth/callback?code=valid_code&returnTo=%2Fvehicles` → `exchangeCodeForSession` викликано; відповідь 302 до `/vehicles`; `Set-Cookie` header містить session cookie (HttpOnly).
2. **AC-02 (error):** GET `/auth/callback?code=invalid_code` (мок Supabase повертає error) → 302 до `/sign-in?error=oauth_failed`; session cookie не встановлено.
3. **AC-02 (no code):** GET `/auth/callback` (без `code`) → 302 до `/sign-in?error=oauth_failed`.
4. **Open redirect guard:** GET `/auth/callback?code=valid&returnTo=https://evil.com` → redirect до `/vehicles` (не до external URL).
5. **NFR session rotation:** Два послідовних виклики `/auth/callback?code=...` → session tokens відрізняються (мок підтверджує `exchangeCodeForSession` викликається двічі і повертає різні токени).

**`src/__tests__/auth/sign-out.test.ts`:**

6. **AC-05 (sign-out):** POST `/auth/sign-out` → `signOut()` викликано; відповідь 302 до `/sign-in`; `Set-Cookie` header очищає session cookie (Max-Age=0 або expires в минулому).
7. **AC-04 (passive restore):** Session зберігається між запитами — middleware повертає `NextResponse.next()` для валідної сесії і не змінює токен (мок перевіряє, що `exchangeCodeForSession` не викликався під час пасивного відновлення).

## Definition of Done

- [ ] Усі 7 сценаріїв мають зелені тести
- [ ] Тест open redirect підтверджує що external `returnTo` ігнорується
- [ ] Тест NFR session rotation підтверджує нові токени при кожному sign-in
- [ ] `npm test` проходить; `npm run lint` чистий

## Notes

- Тести мокують `@supabase/ssr` або `@/lib/supabase/server` — не реальний Supabase instance.
- `next-test-api-route-handler` або аналог для тестування Route Handlers.
- Тест AC-04 (passive restore) може бути lightweight unit test для middleware — якщо так, перенести в T7; якщо E2E — залишити тут.
