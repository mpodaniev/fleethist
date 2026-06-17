## Summary

Додає Google OAuth автентифікацію з persistent сесіями через Supabase SSR. Неавтентифіковані відвідувачі перенаправляються на `/sign-in`; сесія зберігається між відвідуваннями через HttpOnly cookie. Деталі: [`docs/features/auth/spec.md`](docs/features/auth/spec.md).

## Acceptance criteria

- AC-01 — Google OAuth happy path: вхід → `/vehicles` ✓
- AC-02 — OAuth error / cancel → повернення на sign-in з повідомленням ✓
- AC-03 — Unauth Visitor → redirect на sign-in без розкриття даних ✓
- AC-04 — Session persist через cookie bridge (HttpOnly) ✓
- AC-05 — Sign-out → сесія знищена, redirect на sign-in ✓
- AC-06 — Expired session → returnTo збережено, identity check при повторному вході ✓
- AC-07 — Автентифікований user на `/sign-in` → redirect на `/vehicles` ✓

## Design

- Spec: `docs/features/auth/spec.md`
- Architecture: `docs/features/auth/sad.md`
- Decisions: `docs/features/auth/adr/`
  - ADR-0001: HttpOnly cookie замість localStorage
  - ADR-0002: Валідація сесії у Next.js middleware

## Tasks (commits)

- `03a995e` T1: Supabase SSR client factory functions
- `50dea98` T2: Next.js middleware — session validation and redirect
- `c1faf1a` T3: OAuth callback route handler
- `d504e98` T4: Sign-out route handler
- `cfb2fa2` T5: Sign-in page UI
- `1624b56` T6: Protected vehicles page shell
- `8d3935a` T7: Integration tests — middleware redirect flows
- `720a9f0` T8: Integration tests — OAuth callback and sign-out flows
- `1a08edf` Fix: 5 review blockers (B1 cookie bridge, B2 returnTo+identity, M1/M4/M5)
- `e109b65` Docs: review record updated to PASS

## Verification

- Unit + Integration (mock-level): **42/42 passed** (8 suites)
- Lint: **clean** (ESLint)
- TypeScript: **clean** (`tsc --noEmit`)
- Real E2E (AC-01): відкладено до деплою на Vercel зі справжнім Supabase project (вимагає Google OAuth credentials — немає у CI-середовищі)

## Operational notes

- Migration: немає.
- Config: потрібні `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`; увімкнути Google OAuth provider у Supabase Dashboard.
- Rollback: реверт гілки; захищені маршрути стануть публічними.

## Deferred (spec §8)

- AC-01 data isolation («тільки свої vehicles») — відкладено до фічі `vehicles`.
- Реальні Supabase integration tests — відкладено до `vehicles` CI або pre-release.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
