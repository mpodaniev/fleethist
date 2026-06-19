---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Mykhailo Podaniev"]
updated_at: "2026-06-17"
feature_size: "M"
---

# Test plan — auth

Google OAuth sign-in via Supabase Auth: session creation, session persistence, sign-out, and middleware-enforced access control. Every acceptance criterion maps to an integration test against a real, ephemeral Supabase stack.

## Levels

| Level | Scope | Strategy |
|---|---|---|
| Unit | <!-- N/A: no pure logic functions identified — all behaviour is tied to Supabase Auth or Next.js middleware I/O --> | — |
| Integration | Middleware and route handlers against a real Supabase Auth dependency. | Ephemeral local Supabase stack (e.g. spun up via its CLI docker images) per suite; torn down after. |
| Contract | <!-- N/A: Supabase Auth SDK encapsulates the contract; no hand-rolled API boundary between participants --> | — |
| E2E | <!-- N/A: user chose integration-only coverage --> | — |
| Load | NFR validation — 2 numeric NFRs in spec §6. | The load tool already in the repo, or e.g. k6 or Locust; run pre-release. |
| Component *(UI surface declared)* | <!-- N/A: sign-in page has no logic-bearing component to isolate --> | — |
| Visual-regression *(web UI)* | <!-- N/A: deferred — sign-in page is a single button; no baseline needed for MVP --> | — |
| E2E-through-UI *(web UI)* | <!-- N/A: user chose integration-only coverage --> | — |

## AC coverage

| AC (spec.md §5) | Test name | Level | Expected outcome |
|---|---|---|---|
| AC-01 — happy path: Google sign-in | successful OAuth callback creates session and lands Owner on vehicles list | integration | session cookie set; Owner reaches /vehicles seeing only their own records; no other Owner's data present |
| AC-02 — error: OAuth cancelled or Google error | cancelled consent or Google error returns Visitor to sign-in with notice | integration | no session cookie set; Visitor lands on sign-in page; generic notice displayed |
| AC-03 — authorization: unauthenticated Visitor opens protected route | unauthenticated request to protected route is redirected without leaking data | integration | redirect to /sign-in; response body contains no Owner data; no record count or identifier in response |
| AC-03 — authorization: unauthenticated Visitor opens protected API route | unauthenticated API request is rejected without leaking data | integration | redirect to /sign-in; API response does not include vehicles, events, or any Owner record |
| AC-04 — domain invariant: session persists across browser restart | existing valid session cookie grants access without re-authentication | integration | request with valid session cookie reaches /vehicles without redirect; sign-in page not shown |
| AC-04 — NFR: session token unchanged on passive session restore | passive session restore does not issue a new token | integration | session cookie value before and after the request is the same |
| AC-05 — happy path: sign out | sign-out clears session and redirects to sign-in | integration | session cookie absent after sign-out; subsequent request to /vehicles redirected to sign-in |
| AC-05 — sign-out does not revoke Google authorization | Google OAuth app access remains valid after sign-out | integration | Google identity can be used to sign in again immediately after sign-out |
| AC-06 — cross-context: externally invalidated session | expired or revoked token triggers redirect with returnTo and notice | integration | redirect to /sign-in?returnTo=\<url\>&notice=session_ended; notice visible on sign-in page |
| AC-06 — cross-context: re-auth with same identity returns to saved URL | after re-authentication with same Google identity, Owner lands on saved returnTo URL | integration | Owner reaches the page they were on before session was invalidated |
| AC-06 — cross-context: different identity discards saved URL | after re-authentication with a different Google identity, saved URL is discarded | integration | different Owner lands on their own /vehicles; saved returnTo URL not used |
| AC-06 — NFR: new token issued on re-authentication after external invalidation | forced re-authentication produces a new session token | integration | session cookie value after re-auth differs from the invalidated token |
| AC-07 — domain invariant: authenticated Owner visits sign-in page | Owner with active session is redirected away from sign-in page | integration | redirect to /vehicles without re-authentication prompt |
| NFR — session token rotation on sign-in | each new sign-in event issues a distinct session token | integration | session cookie value after sign-in differs from any previous token for that Owner |

## Edge cases / error paths

- OAuth callback receives a missing or empty `code` parameter → expected: redirect to sign-in with generic notice; no session cookie created
- OAuth callback receives a reused or expired `code` → expected: Supabase Auth rejects the exchange; redirect to sign-in with generic notice; no session cookie created
- Session cookie is present but its value is tampered or truncated → expected: middleware detects invalid token; redirect to sign-in; no Owner data returned
- Google OAuth provider unreachable at sign-in initiation → expected: sign-in page shows generic "sign-in is temporarily unavailable" notice; no stack trace or provider-specific error message exposed
- Protected route receives a request with a valid cookie belonging to a different Owner's user_id → expected: only the requesting Owner's own records are returned; no cross-Owner data leakage

## Test data

- **Seed strategy:** Create test Owner accounts directly in the ephemeral Supabase Auth instance using the Supabase Admin API (no real Google identity required for integration tests); seed vehicle records tied to the test Owner's `user_id` to verify data isolation.
- **Google OAuth stub:** For the OAuth callback integration tests, inject a known `code` that the local Supabase Auth stack accepts (local Supabase supports a test OAuth provider or custom token injection); no real Google credentials used in tests.
- **Integration dependency:** Ephemeral local Supabase stack (Auth + PostgreSQL) — not a mock. Spin up per suite, tear down after.
- **Cleanup boundary:** Per-suite — sign out and delete test Owner accounts after the suite completes; cookie state is reset between tests by clearing cookies in the test client.

## NFR validation (load)

- **OAuth callback p95 ≤ 500 ms** → scenario: send 50 requests/s to `GET /auth/callback?code=<valid>` for 3 minutes; assert p95 server-side processing time ≤ 500 ms (excluding Google's own roundtrip); use the load tool already in the repo, or e.g. k6 or Locust.
- **Session validation p95 ≤ 50 ms** → scenario: send 200 requests/s to a protected route (`GET /vehicles`) with a valid session cookie for 3 minutes; assert p95 middleware timing ≤ 50 ms; measure via server-side timing header or Vercel request log, not client-side network time.

## CI placement

- **On every PR:** integration tests (fast; the ephemeral Supabase stack starts in ~10 s with the CLI docker images).
- **Pre-release / schedule:** load tests (heavier; require a stable environment and longer run time).
