# FluxOS security and permissions

**P02-S03 · Approved pilot policy for v0.1.0 · 30 December 2026**

The pilot supports one owner on one Ubuntu host. An authorised device can reach the sign-in screen over private HTTPS. Only a signed-in owner can read system data. A dashboard session grants no authority to change Ubuntu, Docker or network settings.

## 1. Permission matrix

Check permissions in Go for each request and stream. Derive the user from the server session. Reject unknown permissions and routes by default.

| Actor | Allowed operations | Boundary |
|---|---|---|
| Visitor | Load public UI assets and submit sign-in | No readings, account discovery, registration or recovery |
| Owner | Read overview, history and events with monitoring.read, read audit records with audit.read, read own session metadata and explicitly renew or end own session | No shell, uploads, deployment or power actions |
| Ubuntu administrator | Run initial setup or owner recovery from a privileged host terminal | No web equivalent. Keep key-based SSH independent |
| FluxOS process | Read named sensors, probe the fixed welcome URL, access application tables with limited grants | No sudo, Docker socket, arbitrary probes, schema ownership or credential changes |
| Database migration identity | Own schema and apply reviewed migrations | Separate from maintenance. Credentials unavailable to the web process |
| Database maintenance identity | Execute bounded expiry operations | No schema changes. Credentials unavailable to the web process |

Store a stable user ID and explicit grants. Keep four least-privilege database identities for runtime, host administration, migration and maintenance. These database identities are separate from the single FluxOS owner account. Future personal files must have resource ownership checks before sharing is enabled. See [ADR-002](../decisions/adr-002-database-identities.md).

## 2. Enrolment and recovery

1. The administrator invokes a local setup utility on the host. Read the new FluxOS password twice through a hidden terminal prompt. Never accept it in command arguments. Keep it separate from the Ubuntu password.
2. In one database transaction enforce a single owner, add grants and record creation. Concurrent attempts must yield one owner. A restart or missing database must never expose a setup page.
3. For recovery, the administrator confirms the existing owner ID, enters a new password, increments the credential version, revokes every session and records recovery in one transaction. Preserve identity and history. Abort on credential or revocation failure. If only the audit write fails, preserve recovery and revocation and record a sanitised local diagnostic, as approved in P02-S04. Reject any login finishing with the previous credential version.
4. Verify old sessions fail on both phone and PC, then sign in again. If a device is lost, remove its tailnet access separately. Recovery does not change SSH keys.

## 3. Sign-in policy

- Accept 15–128 Unicode characters, spaces and pasted passphrases. Reject common or compromised choices against a local blocklist. Avoid composition rules, silent truncation and routine forced changes.
- Use a maintained Argon2id implementation with a fresh random salt per password. Start with 19 MiB, two iterations and parallelism one. Benchmark on the pilot and increase cost as feasible. Store parameters with the hash.
- Return one generic failure response for invalid credentials. Use comparable verification work for unknown accounts. After five failures in 15 minutes per account apply increasing delays capped at 60 seconds. Also limit total concurrent verifications to two, bound queued work and reject excess attempts. Avoid permanent lockout.
- Never trust a browser-supplied identity or forwarded IP. Enforce the configured HTTPS origin and host, including port, on sign-in and all state changes. Require JSON and a custom request header. Add a session-bound CSRF token for signed-in changes. Disable cross-origin API access.

## 4. Session lifecycle

Issue a fresh 32-byte random opaque token on successful sign-in. Store only its digest in PostgreSQL with the user ID, credential version, issue time, last interaction, expiry and revocation time. Use a host-only __Host-fluxos cookie with Secure, HttpOnly, SameSite=Strict and Path=/.

**Pilot defaults** are 30 minutes idle and 12 hours absolute. Enforce both on the server. Authenticated `GET /api/v1/session` returns UTC server time, idle expiry and absolute expiry with `Cache-Control: no-store`. All GET requests leave session lifetime unchanged.

Warn two minutes before idle expiry and offer a deliberate refresh. Only `POST /api/v1/session/refresh` on explicit user interaction may renew idle time. Require a valid session, origin and host validation, and a session-bound CSRF token. Return updated session metadata with `Cache-Control: no-store`. Expired or revoked sessions cannot be renewed. Keep the absolute deadline fixed. Background polling, telemetry, automatic retries, reconnects and SSE never extend session lifetime. See [ADR-003](../decisions/adr-003-session-renewal.md).

Check the session and grant before each protected response and event emission. Recheck at least every five seconds during quiet streams. On logout revoke the browser session, clear its cookie and end its live streams. Other devices remain signed in until their own expiry or global recovery. Clear sensitive views in all affected tabs and revalidate on browser history restoration. Use no-store for protected responses.

If the database is unavailable, return 503 and stop protected streams. Hide sensitive views and show a connection warning. If logout cannot be persisted, clear local state and warn that server revocation is unconfirmed. Retry revocation after recovery or use the host recovery utility.

## 5. Deployment boundaries

Keep the Go listener on loopback behind private Tailscale Serve. Restrict tailnet reachability to intended devices or users. Preserve the independent SSH recovery path. Do not enable public publishing.

For staging on 8443, remember that browser cookies can reach the same hostname on 443. Use an isolated test browser profile, keep the welcome page trusted and free of cookie logging, and revoke all test sessions before cutover. Revoke pilot sessions before rollback. Host future untrusted apps on separate hostnames.

Probe only `http://127.0.0.1:8080/`. Require HTTP 200 and the `Flux Server` content marker, enforce a two-second timeout and a bounded response size, and disable redirects. Never forward credentials, including browser cookies or authorisation headers, or accept a user-controlled target URL. Keep secrets out of the frontend, repository, service arguments and diagnostic exports.

## 6. Accountability and retention

Record owner creation, sign-in outcomes, throttling, logout, expiry, permission denials and recovery. Include UTC time, event type, stable actor ID when known, outcome and a non-secret correlation ID. Exclude raw credentials, tokens, headers and request bodies. Limit repeated noise using counted summaries.

Retain 90 days of audit history, separate from the 24-hour retention for host readings and app probe results. Allow the runtime to append and read audit rows. Reserve deletion for scheduled maintenance. Fail a new sign-in if its audit event cannot be persisted. Never block revocation solely because logging failed. Record a sanitised local diagnostic on audit failure.

## 7. Evidence required before release

| Test | Passing result |
|---|---|
| S01 · F01 | Concurrent setup creates one owner. Repeating setup after restart fails. |
| S02 · F02 | Anonymous requests and streams return 401. An authenticated test identity missing the required grant receives 403. |
| S03 · F02 | With two tabs and a phone, PC logout ends both PC streams within five seconds. Phone remains active. Recovery ends all sessions. |
| S04 · F02 | Session metadata reports server time and both deadlines without renewing. GET requests, telemetry, polling, retries and SSE leave idle expiry unchanged. The two-minute warning offers a deliberate refresh. An authenticated, same-origin refresh with valid CSRF extends idle time within the absolute deadline. Missing CSRF, cross-origin requests, expiration and revocation prevent renewal. |
| S05 · F08 | Audit records show outcomes without credentials. A retention test removes only expired records. |
| S06 · F09 | Reboot preserves owner identity. SSH recovery works while the web app is stopped. Database outage blocks protected data. |
| S07 · Isolation | The service account cannot access Docker, change owner credentials or run privileged commands. Database identities have separate privileges, and maintenance cannot apply migrations. Staging sessions fail after cutover. |
| S08 · F01 | Repeated failed sign-ins trigger delays, legitimate access recovers and concurrent hashing stays within budget. |

These are planned tests. No live server changes or security tests are represented by this specification.

## References

- [NIST SP 800-63B-4, password requirements](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

The timeout, throttling and retention values are approved pilot defaults.
