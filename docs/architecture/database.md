# FluxOS database architecture

**P02-S04 · Approved design · 30 December 2026**
**Product** FluxOS · **Repository** [iflux-jr/FluxServer](https://github.com/iflux-jr/FluxServer) · **Target** v0.1.0

## 1. Scope and placement

Use the approved local PostgreSQL database named fluxos for a single Ubuntu host. Store the database on the system volume so the Control Center can report an unavailable application volume while the host is running. Connect locally via a Unix socket. Use pilot measurements to guide optimisation. A change of database technology requires a separate architectural review. Keep credentials, host-specific settings, logs and database dumps out of the public repository. See [ADR-001](../decisions/adr-001-postgresql.md).

The nine application tables below support a single owner, independent sign-ins on multiple devices, explicit permissions, host and app telemetry, and auditing. The migration tool maintains its own version ledger. Personal files and deployment records belong to later releases.

## 2. Logical schema

All instants use timestamptz. Use UTC at the application boundary and localise only for display. PK means primary key and FK means foreign key. Fields are required unless marked optional.

| Table | Keys and fields | Rules and indexes |
|---|---|---|
| users | id UUID PK, login_key text, created_at | Unique normalised login_key. A unique index on the constant expression (1) limits this pilot to one row. Drop that index only after resource isolation tests pass. |
| credentials | user_id UUID PK and FK to users, password_hash text, version bigint, changed_at | Version starts at 1 and must be positive. Store the encoded Argon2id hash with salt and parameters. Only host administration can write. |
| user_grants | user_id UUID FK to users, permission text | Composite PK over both fields. Allow only monitoring.read and audit.read. Missing grants deny access. |
| sessions | id UUID PK, user_id UUID FK to users, token_digest bytea, credential_version bigint, issued_at, last_interaction_at, expires_at, revoked_at optional | Unique 32-byte digest. Index expires_at and active rows by user_id. Require issued_at ≤ last_interaction_at ≤ expires_at. Cap lifetime at 12 hours. |
| login_limits | bucket bytea PK, window_started_at, failures integer, blocked_until optional, updated_at | Use bounded, opaque account buckets and one shared unknown-account bucket. Nonnegative counters. Index updated_at. |
| audit_events | id bigint identity PK, occurred_at, actor_id UUID optional FK to users, kind text, outcome text, correlation_id UUID, count integer | Positive count. Closed event and outcome lists. No raw request data. Index (occurred_at DESC, id DESC) for stable pagination. |
| host_samples | sampled_at PK, boot_id UUID, uptime_s bigint, cpu_pct, load_1m, ram_total_b, ram_available_b, swap_total_b, swap_used_b, ac_online, battery_pct, temperature_c, sensor_label | Time is required. Other readings may be absent. Use bigint for sizes, boolean for AC and numeric readings for percentages. Enforce 0–100 for percentages and nonnegative sizes. |
| health_checks | sampled_at FK to host_samples, check_key text, state text, total_b bigint optional, available_b bigint optional | Composite PK (sampled_at, check_key). Index (check_key, sampled_at DESC). Keys are root and srv. States are ok, failed, missing and unknown. Cascade only on sample deletion. |
| app_probe_results | checked_at timestamptz PK, state text, latency_ms integer optional | Timestamp each completed welcome probe attempt independently. States are ok and failed. Require nonnegative latency when recorded. No host sample foreign key. |

Each user has one credential row and many grants, sessions and audit events. Anonymous attempts use a null actor. An actor deletion must never cascade into audit history. Each host sample has up to two storage check rows. A missing row means unknown. Read the latest probe result independently of the latest host sample. Derive freshness for each from its own timestamp and policy. Historical success cannot establish current health. See [ADR-004](../decisions/adr-004-independent-health-checks.md).

## 3. Transaction rules

1. **Bootstrap.** Insert the owner, credential, two grants and creation event atomically. Database uniqueness decides concurrent attempts. Roll back all writes on failure.
2. **Sign-in.** Check throttling, then verify the password outside a long transaction. Lock the credential row through a restricted database routine and recheck its version before committing the session and audit event together. Issue the cookie only after commit. Limit concurrent hash work to two.
3. **Throttling.** Increment failures atomically within a 15-minute window. From failure five use a delay starting at one second and doubling up to 60 seconds. Reset on successful authentication. Keep the database authoritative across restarts.
4. **Authorisation and renewal.** Require a matching digest, current credential version, unrevoked session, required grants, idle age below 30 minutes and absolute age below 12 hours. Check before each protected response and event, and at least every five seconds while quiet. `GET /api/v1/session` reads server time and both deadlines without writing interaction time. Only a valid, explicit `POST /api/v1/session/refresh` may update `last_interaction_at` after sign-in. Recheck validity as part of the update so expired or revoked sessions cannot be revived. Keep the absolute expiry fixed. GET requests, polling, telemetry, automatic retries and SSE never update interaction time. See [ADR-003](../decisions/adr-003-session-renewal.md).
5. **Logout and recovery.** Revoke the current session before best-effort logout logging. Recovery locks the credential row, changes the hash, increments its version and revokes all sessions. Attempt the recovery event within a savepoint. If only logging fails, preserve revocation and emit a sanitised local diagnostic. This resolves the tension between atomic recovery and the approved requirement to preserve revocation. This recovery exception is approved for the pilot.
6. **Host sampling.** Every five seconds write the host row and available storage checks together. Record a failed or missing storage check without losing host readings. Ignore duplicate sample timestamps. Leave gaps during outages and restart CPU delta calculations when boot_id changes.
7. **App probing.** Schedule the bounded welcome probe separately and commit each timestamped result independently of host samples. Write negative probe outcomes even if host sampling fails. Select the latest result by `checked_at` for overview and emit probe updates independently of host sample events while the API and authentication dependencies are operational.

## 4. Permissions and maintenance

| Database identity | Allowed work |
|---|---|
| Runtime | Read identity and grants, verify credentials through restricted access, manage sessions and limits through scoped operations, append and read host readings, app probe results and audit records. No schema changes, grant edits, credential writes or audit deletion. |
| Host administration | Execute owner setup and recovery through scoped operations. Credentials unavailable to the web service. |
| Migration | Own schema and apply reviewed migrations during deployment. No interactive application access. |
| Maintenance | Execute bounded expiry operations only. |

Revoke public schema creation and default routine execution. Grant each operation explicitly to its database identity. Keep migration and maintenance separate, with distinct credentials. For privileged routines, fix the search path to trusted schemas, qualify objects and exclude user-controlled SQL. See [ADR-002](../decisions/adr-002-database-identities.md).

Run hourly cleanup in small batches. Filter API results to the approved window even between runs. Keep host readings and app probe results for 24 hours, expiring each by its own timestamp. Expire storage check rows with their host samples. Keep audit records for 90 days. At five-second host intervals a full day contains 17,280 host samples and up to 34,560 storage check rows. Probe row count depends on its separate schedule. Delete revoked or expired sessions after 24 hours and inactive throttle buckets after one day. Check expiry synchronously on requests. Cleanup timing never grants access.

## 5. Migration and release checks

- Apply numbered migrations for identity, sessions and limits, auditing, host and probe telemetry, then privileges. Keep migration checksums. Reject unexpected version drift. Never auto-create an owner during migration.
- Test on a clean database and an upgrade fixture. Before a destructive upgrade, create an encrypted off-device backup, restore it into an isolated database and verify counts and grants. Revoke restored sessions before bringing a restored system online.
- Test concurrent setup, duplicate grants, stale logins racing recovery, two-tab logout, independent phone sessions and audit failure during revocation. Exercise all four identities. Verify that maintenance cannot apply migrations and the runtime cannot execute maintenance operations.
- Use a simulated clock for both session limits and independent retention cutoffs. Verify a probe result can be inserted, queried and retained without a corresponding host sample, and that deleting a host sample removes only its associated storage checks. Check query plans with one day of telemetry and a representative audit history. Confirm no duplicate Docker storage and no substitution of root statistics for a missing /srv.
- Verify restart recovery and private HTTPS. Measure CPU and memory on the pilot. No migration or live database test has run as part of this design review.
