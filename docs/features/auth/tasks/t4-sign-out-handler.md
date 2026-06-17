---
id: T4
title: "Implement sign-out route handler"
layer: "ports"
deps: ["T1"]
acs: ["AC-05"]
files_hint: ["src/app/(auth)/auth/sign-out/route.ts"]
owner: "Mykhailo Podaniev"
estimate: "S"
status: "todo"
---

# T4 — Implement sign-out route handler

## Why

Owner має можливість явно завершити сесію — [spec §5 AC-05](../spec.md). Видалення session cookie сервером (а не клієнтом) гарантує, що HttpOnly cookie дійсно очищається (недоступна JavaScript-у за [ADR-0001](../adr/0001-store-session-in-httponly-cookie.md)).

## What

`src/app/(auth)/auth/sign-out/route.ts` — Next.js Route Handler (POST):

1. Викликати `supabase.auth.signOut()` — Supabase очищає session в Auth і видаляє cookie через cookie-adapter.
2. Redirect на `/sign-in` (HTTP 302).
3. **Не** відкликати Google-авторизацію — spec §3 Non-goals і AC-05 явно вказують, що Google authorization token не відкликається.

## Definition of Done

- [ ] POST `/auth/sign-out` → cookie очищено, redirect 302 на `/sign-in` (AC-05)
- [ ] Наступний GET `/vehicles` після sign-out → middleware редиректить на `/sign-in` (підтверджено в T8)
- [ ] Google OAuth access залишається активним (не перевіряємо в тестах — документуємо в коментарі)
- [ ] `npm run lint` і `npm run build` проходять

## Notes

- Маршрут має бути POST, не GET — запобігає випадковому sign-out через prefetch або link crawl.
- Кнопка sign-out в T6 надсилає form POST або `fetch` з методом POST на `/auth/sign-out`.
