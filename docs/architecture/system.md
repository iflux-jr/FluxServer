# FluxOS system architecture

**P02-S02 · Approved architecture · 30 December 2026**
Targets the approved v0.1.0 requirements F01–F09. This is a design for one Ubuntu host. Deployment remains pending.

## 1. What the owner sees

After signing in, the owner lands on the Control Center overview. It answers three questions in order.

1. **Is the data current?** Show the last successful sample and any connection warning.
2. **What needs attention?** Show actionable warnings by severity. Report application failures, missing storage and power state independently.
3. **What changed?** Label historical readings with their timestamps and show a day of resource history with gaps where no samples arrived.

The future Personal Desktop will share the browser shell, session, permissions, notifications and visual components. Reserve separate routes for each experience. Ship only the Control Center in this release.

## 2. Application boundary

Use one Go application managed by systemd. Embed the React, TypeScript and Vite production build in the executable. Keep the API, sampling and health checks in separate modules within that process. This makes the dashboard independent of the Docker workload it monitors and avoids a second web proxy.

| Component | Responsibility | Failure behaviour |
|---|---|---|
| Tailscale Serve | Private HTTPS to the loopback listener | Keep the existing SSH recovery path available independently of the web app |
| Browser | Render the last known sample, history and accessibility labels | Mark disconnected or stale locally even if the server sends no further events |
| Go web module | Sessions, permissions, bounded history queries and event streams | Deny protected requests when session validity cannot be established |
| Host sampler | One five-second schedule for all viewers | Preserve partial results if one sensor fails |
| App probe | Check the fixed local welcome page on its own schedule and persist its own timestamped results | A failed probe changes only the welcome application indicator. Host sampling failure does not interrupt probe collection |
| Local PostgreSQL | Owner, sessions, audit trail, rolling host metrics and independent probe results | Report service unavailable on database failure and retry with bounded backoff |

PostgreSQL is the approved pilot database. Measure its resource usage alongside the web process to guide optimisation. Changing the database technology requires a separate architectural review. Defer Caddy and any privileged agent until a feature requires them. See [ADR-001](../decisions/adr-001-postgresql.md).

## 3. Data collection and storage

- Read CPU counters over successive intervals. Discard the first delta after a restart. Read available memory, swap, uptime and hostname from the host. Report load average separately from CPU utilisation.
- Read the system battery and AC adapter from the power supply subsystem. Exclude peripheral batteries. Label temperature by sensor. Mark a reading unavailable when its sensor is missing or inaccessible.
- Verify /srv is a separate mount with the expected configured volume identity before reporting its capacity. Exclude Docker bind mounts. Keep the application database on the system volume so the dashboard can report a missing data volume when Ubuntu is running. A boot blocked by a required mount still needs console recovery.
- Probe only `http://127.0.0.1:8080/`. Require HTTP 200 and the `Flux Server` content marker. Enforce a two-second timeout and a bounded response size. Reject responses that exceed the limit. Disable redirects, forward no credentials and accept no user-controlled target URL. Test remote HTTPS separately.
- Give the probe and the five-second host sampler independent schedules and UTC timestamps. Persist probe results even when there is no host sample. Expire host samples and probe results after 24 hours according to their own timestamps. Five-second host intervals produce 17,280 scheduled host samples per uninterrupted day. Render times locally with a zone label. Leave gaps during outages. See [ADR-004](../decisions/adr-004-independent-health-checks.md).

## 4. Browser contract

All routes below share one HTTPS origin. Protected responses must bypass shared caches.

| Method and route | Purpose | Access |
|---|---|---|
| POST /api/v1/session | Sign in and issue a new session cookie | Rate-limited sign-in |
| GET /api/v1/session | Return UTC `server_time`, `idle_expires_at` and `absolute_expires_at` without renewing | Authenticated session |
| POST /api/v1/session/refresh | Renew the idle deadline on deliberate interaction and return updated session metadata | Authenticated, unexpired, unrevoked session with origin validation and CSRF protection |
| DELETE /api/v1/session | Revoke the session and close its streams | Signed-in owner |
| GET /api/v1/overview | Latest host sample and per-field availability, plus the independently selected latest welcome probe result. Return each source's timestamp and state | Owner with monitoring access |
| GET /api/v1/history | One allowed metric over a bounded time range, at most 24 hours | Owner with monitoring access |
| GET /api/v1/events | Distinct Server-Sent Events for host samples and app probe updates, each with its own timestamp | Owner with monitoring access |
| GET /api/v1/audit | Paginated audit events | Owner with audit access |

Fetch the overview on page load and after reconnecting. Deduplicate each source independently. While the API and authentication dependencies are operational, return and stream current probe results even when host samples are missing or stale. Show connectivity and freshness first. At 30 seconds without a fresh host sample, label the last host values as stale. Determine probe freshness independently from its own timestamp and schedule. Heartbeats refresh neither source. Label old values as historical. Use unknown when no outcome is known, stale for an aged result, unavailable when a reading cannot be obtained, failed for an observed negative check and healthy for a verified current success.

All GET requests are read-only for session lifetime. Polling, telemetry, automatic retries and SSE connections never renew a session. Use the server time and deadlines to warn two minutes before idle expiry and offer a deliberate refresh. Refresh preserves the 12-hour absolute deadline and cannot revive an expired or revoked session. On expiry or revocation, close the stream, clear protected views and require sign-in. See [ADR-003](../decisions/adr-003-session-renewal.md).

## 5. Permissions and recovery

Create the first owner through a local administrative command with an atomic one-time check. Provide a local recovery command that revokes existing sessions and records the event. Keep public registration closed. Use an established password hashing library, opaque server-side sessions, secure HttpOnly cookies and request forgery protection for changes.

Run the service as a dedicated unprivileged account. Grant access only to required readings and its own database. Keep runtime, host administration, migration and maintenance as four least-privilege database identities. Exclude shell execution, sudo, the Docker socket and arbitrary URL probes. Future administrative operations require a separate review and explicitly authorised actions. See [ADR-002](../decisions/adr-002-database-identities.md).

## 6. Pilot rollout and rollback

1. Record the current Serve configuration. Preserve the welcome container at loopback port 8080 and the existing private HTTPS route on 443.
2. Check port availability. Stage FluxOS on loopback port 8090 behind a separate private HTTPS listener, proposed port 8443. Verify sign-in, telemetry and recovery before changing 443.
3. Test on Windows and Android. Stop the welcome container during a controlled test, observe the independent warning, then restore it. Simulate missing mounts using test fixtures. Leave live Docker storage mounted.
4. After acceptance, point private HTTPS 443 at FluxOS. Verify a fresh session and a normal restart. Remove the staging listener after verification.
5. If verification fails, restore the recorded 443 mapping to the welcome service on 8080, confirm the page externally and preserve diagnostic logs. Keep SSH available throughout.

## 7. Release evidence

| Requirements | Evidence to retain |
|---|---|
| F01, F02, F08 | One-time setup, rejected anonymous requests, two-tab logout, owner recovery and redacted audit records |
| F03, F04, F07 | Comparison with host readings, missing-volume fixture, missing sensor and peripheral battery tests |
| F05, F06 | Wrong marker, non-200 response, oversized response, redirect and timeout fixtures. Verify the probe accepts no user target and forwards no credentials. Stop host sampling with API and authentication operational and verify persisted probe updates through overview and SSE. Check independent freshness, state labels, network interruption and recovery |
| F09 | Post-reboot mount checks, service status, fresh HTTPS login and sample timestamp |

Measure combined application and database memory and CPU for ten minutes with one viewer. Compare against the proposed 512 MiB and 5% of one core targets. Repeat with multiple tabs to confirm a single sampler. Record keyboard navigation, both themes and a 360 px viewport check.
