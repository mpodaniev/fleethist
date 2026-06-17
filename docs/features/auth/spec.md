---
status: Draft
owner: "Mykhailo Podaniev"
reviewers: ["Tech Lead"]
updated_at: "2026-06-16"
feature_size: "M"
---

# Spec — auth

> **Glossary:** [CONTEXT](./CONTEXT.md)
> **Reference module / docs / channels used:** None — only the interview, competitive research (Fuelly, Simply Auto, Drivvo, CARFAX, Fuelio), and failure-mode analysis.

## 1. Context

`fleethist` is a web application for tracking vehicle maintenance history — tyre changes, oil changes, chain lubrication, and similar events — for any person's bicycle, car, or other vehicle. Each authenticated user's data is fully isolated: one person's records are never visible to another.

To protect each user's maintenance records from unauthorised access, the app requires identity confirmation before showing or accepting any data. Without authentication, any person who knows a URL could read or modify another person's records.

The chosen approach is identity delegation via a trusted third-party identity provider: each user authenticates through their existing Google identity, eliminating the need to manage a separate password, a password-reset flow, or an account-creation form. This puts credential management on Google and gives each user a single, frictionless entry point.

Email + password authentication is a planned future addition; the MVP ships with Google sign-in only. Account linking (merging a future email+password credential to the same Owner record) is deferred to that future iteration.

## 2. Goals

- Any person with a Google account can access their own maintenance records without creating a separate password, reducing first-login friction to a single Google consent click.
- All maintenance records remain invisible to unauthenticated Visitors, so each Owner's data is private by default.
- Once signed in, the Owner is never unexpectedly interrupted mid-task by a session expiry, because the session persists until they explicitly choose to sign out.

## 3. Non-goals

- **Email + password registration** — deferred to a future iteration; only Google OAuth is in scope for this release.
- **Account settings page** (change profile, delete account) — not needed for MVP; an Owner with a managed Google identity has no in-app settings to change.
- **Data sharing or team access** — each Owner's data is isolated; no sharing, collaboration, or role management is in scope.
- **Two-factor authentication (2FA) / MFA** — delegated entirely to Google; the app itself adds no second factor.

## 4. User stories

### US-01: Sign in with Google
**As a** Visitor
**I want** to sign in using my Google account
**So that** I can access my own maintenance records without creating a separate password

### US-02: Stay signed in across visits
**As an** Owner
**I want** my session to persist after I close and reopen the app on the same device
**So that** I do not have to sign in again on my own trusted devices

### US-03: Sign out of the app
**As an** Owner
**I want** to explicitly sign out
**So that** I can secure my account when using a shared device

### US-04: Access my vehicles after sign-in
**As an** Owner
**I want** to see my vehicles list immediately after signing in
**So that** I can start using the app without extra steps

### US-05: Be redirected when not authenticated
**As a** Visitor
**I want** to be directed to the sign-in page when I open a protected URL
**So that** the reason I cannot see the content is clear

## 5. Acceptance criteria

### AC-01 (US-01) — happy path
**Given** a Visitor opens the sign-in page and clicks "Sign in with Google"
**When** the Visitor completes Google's consent flow and grants the app access to their identity
**Then** the system recognises the Google identity, creates or resumes that Owner's session, and lands the Owner on their vehicles list showing only their own vehicles

### AC-02 (US-01) — error
**Given** a Visitor begins the Google sign-in flow
**When** the Visitor cancels the Google consent screen or Google returns an error
**Then** the system returns the Visitor to the sign-in page and explains that sign-in was not completed

### AC-03 (US-05) — authorization
**Given** a Visitor (no active session) requests any page that belongs to an Owner's data
**When** the Visitor opens or navigates to that page
**Then** the system redirects the Visitor to the sign-in page and does not reveal any Owner data or confirm that any such data exists

### AC-04 (US-02) — domain invariant
**Given** an Owner has an active session in a browser on a device
**When** the Owner closes and reopens the app in the same browser on the same device
**Then** the system restores the Owner's session without prompting for sign-in; opening the app in a different browser or on a different device requires a new sign-in

### AC-05 (US-03) — happy path
**Given** an Owner is signed in
**When** the Owner chooses to sign out
**Then** the system ends the session and removes all locally stored session data from the browser, without revoking the Owner's Google authorization; subsequent page loads no longer show any Owner data and the Owner is returned to the sign-in page

### AC-06 (US-05) — cross-context
**Given** an Owner's session is invalidated by an external event (such as the Owner revoking the app's access through their Google account settings)
**When** the Owner attempts to view or update their records
**Then** the system detects the invalid session, saves the current page URL, redirects the Owner to the sign-in page with a notice that the session ended, and after successful re-authentication with the same Google identity returns the Owner to the page they were on; if a different Google identity signs in, the saved URL is discarded and that Owner is taken to their own vehicles list

### AC-07 (US-04) — domain invariant
**Given** an Owner already has an active session
**When** the Owner navigates directly to the sign-in page
**Then** the system redirects the Owner to their vehicles list without requiring them to sign in again

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Latency p95 — OAuth callback processing | ≤ 500 ms | server-side request log, excluding Google's own roundtrip |
| Latency p95 — session validation per protected page | ≤ 50 ms | server-side middleware timing |
| Availability | ≥ 99.5% excluding Google-caused outages | monthly uptime window; Google OAuth unavailability is logged separately and does not count against the target |
| Session token rotation | New token issued on every sign-in event, including forced re-authentication after external session invalidation (AC-06) | integration test asserts new token on each sign-in; token unchanged on passive session restore (AC-04) |

## 6.1 Security / privacy

- **Data classification:** Confidential — the auth session binds a real Google identity to all of that Owner's personal records.
- **Personal data touched:** Google profile email address and display name (read-only, used to identify the Owner's record set; not shared with third parties).
- **AuthZ/AuthN impact:** All pages except the sign-in page require an active Owner session. Every request to a protected page checks for a valid session before returning any data. Unauthenticated requests are denied; the existence of any record is not confirmed.
- **Abuse cases:**
  - *Persistent session on a shared or lost device*: the Owner has no in-app session revocation tool in MVP; mitigated by the explicit sign-out action; the residual lost-device risk is accepted for MVP.
  - *Google OAuth unavailable*: the sign-in page shows a human-readable notice that sign-in is temporarily unavailable.
  - *Unauthenticated enumeration*: a Visitor who guesses a protected URL sees only the sign-in page — no record identifiers, counts, or existence signals are exposed.
  - *Session fixation on OAuth callback*: a new session token must be issued after every successful OAuth callback.
- **Security review:** Required — this establishes the app's only authentication boundary.

## 7. Metrics / KPIs

- **Successful sign-in rate** — baseline: 0 (new feature), target: ≥ 95% of initiated sign-in flows complete successfully within 30 days of launch.
- **Unexpected session interruption rate** — baseline: 0, target: ≤ 1% of active sessions end with an unexpected redirect to sign-in (not Owner-initiated) within 30 days.
- **OAuth error rate** — baseline: 0, target: ≤ 2% of OAuth callbacks result in an error shown to the Visitor within 30 days.

## 8. Open questions

- [x] Should the sign-in page show a specific "Google is currently unavailable" notice, or a generic "sign-in failed" message when the OAuth provider is unreachable? **Decision: generic message.** — resolved: 2026-06-16 (sdd:design)
- [x] Should the post-login redirect preserve query parameters in addition to the path? **Decision: preserve full URL (path + query params) — simpler implementation.** — resolved: 2026-06-16 (sdd:design)
- [ ] **AC-01 data isolation** — "shows only their own vehicles" not implemented in auth shell; deferred to `vehicles` feature where data fetching is built. Owner: vehicles feature. Condition: when vehicles list query is implemented. — opened: 2026-06-17 (sdd:review)
- [ ] **Real Supabase integration tests** — `test-plan.md` declared ephemeral Supabase stack; actual tests are mock-level. Deferred to `vehicles` feature CI or pre-release stage. Owner: Mykhailo Podaniev. — opened: 2026-06-17 (sdd:review)
