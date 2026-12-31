# FluxServer contributor instructions

**P02-S07 · Approved for the v0.1.0 pilot · 30 December 2026**

FluxServer is the repository for FluxOS. The v0.1.0 pilot gives one owner a private, read-only view of one Ubuntu host. The Control Center is the first interface. The Personal Desktop, additional accounts, deployment controls, shell access and power actions belong to later releases.

## Start each task

1. Identify the requested sprint, its acceptance criteria and affected files. Read the applicable repository instructions, documentation, manifests and CI workflows before editing.
2. Inspect the working tree. Preserve unrelated work and keep the diff focused. Follow existing project conventions as they emerge.
3. Treat the repository as public. Use synthetic names, addresses and data in examples and tests. Keep credentials, private network details, personal screenshots, database dumps and local configuration out of source control, logs and issue reports.
4. Work locally unless the task authorises a remote operation. Keep public code publication and private server deployment separate. Never infer deployment permission from design approval.

## Sprint order

| Sprint | Deliverable | Evidence required |
|---|---|---|
| P03-S01 | Go service with embedded React, TypeScript, Vite and Tailwind UI | Clean build, sign-in shell, Windows setup instructions and Linux CI |
| P03-S02 | PostgreSQL schema, roles, owner setup and recovery | Migration, concurrency, rollback and privilege tests |
| P03-S03 | Authentication, grants, audit and session lifecycle | Anonymous denial, throttling, revocation, expiry and recovery tests |
| P03-S04 | Responsive Control Center against typed fixtures | Desktop and phone comparisons, keyboard, touch and state tests |
| P04-S01 | Host collector and independent app probe | Compare host readings, simulate missing mounts and sensors |
| P04-S02 | History, retention and Server-Sent Events | Test outages, separate viewers, expiry and reconnects |
| P04-S03 | Live dashboard integration and monitoring CSV | Check units, chart gaps, stale data and export permissions |
| P04-S04 | Private pilot | Reboot, recovery, rollback, resource measurements and remote access evidence |

Follow the requested scope. A planning approval records a decision. Mark implementation and testing separately. Surface any conflict with the approved design before making a consequential change.

## Architecture

- Build one unprivileged Go service managed by systemd. Embed the compiled web assets. Keep HTTP, sessions, database access, sampling and probes in separate modules.
- Develop on Windows and target Ubuntu Linux. Keep OS-specific readers behind interfaces. Use deterministic fixtures for cross-platform tests and visibly label demo data. Never silently substitute fixtures when live data fails.
- Bind the service to loopback behind private Tailscale HTTPS. Keep key-based SSH available independently. Preserve the working welcome service and existing route during staging. Keep the management service independent of Docker.
- Use the approved local PostgreSQL database on the system volume. Pilot measurements guide optimisation. A different database technology requires a separate architectural review. Keep runtime, host administration, migration and maintenance as four least-privilege database identities. Use numbered, checksummed migrations. Never create an owner automatically during startup or migration.
- Keep the web runtime free of root privileges, sudo, arbitrary shell execution, Docker socket access and configurable URL probes. Never make public exposure a deployment default.

## Security invariants

- Bootstrap the single owner through an explicit privileged host command. Enforce uniqueness in the database. Read passwords through a hidden prompt. Keep registration and browser recovery disabled.
- Accept passphrases of 15–128 characters. Use a maintained Argon2id implementation, individual salts and the approved minimum of 19 MiB, two iterations and parallelism one. Limit concurrent verifications to two. Apply progressive delays after five failures in 15 minutes, capped at 60 seconds.
- Check permissions in Go on every protected request and before each event. Require monitoring.read for metrics, history and exports, and audit.read for the audit log. Deny missing grants. Return 401 for missing authentication and 403 for insufficient permission.
- Keep opaque session tokens in Secure, HttpOnly, SameSite=Strict host-only cookies. Store only token digests. Enforce origin checks and CSRF protection for changes. Never cache protected responses or persist private readings in browser storage.
- Enforce 30 minutes idle and 12 hours absolute on the server. Authenticated `GET /api/v1/session` returns server time and both expiry deadlines without renewing. Warn two minutes before idle expiry. Renew only through `POST /api/v1/session/refresh` on explicit user interaction with authentication, origin validation and CSRF protection. GET requests, polling, telemetry, automatic retries and SSE never renew sessions. Reject expiry and revocation on refresh. Revalidate quiet streams at least every five seconds. Logout revokes the current session across tabs. Recovery increments the credential version and revokes all sessions, including those on other devices.
- Fail sign-in if its audit record cannot be saved. Preserve revocation if audit logging alone fails. Emit a sanitised diagnostic. If session validation is unavailable, stop streams, hide protected data and return 503. Never log passwords, tokens, cookies or raw request bodies.

## Monitoring and interface

- Run one sampler per host every five seconds regardless of viewer count. Schedule, timestamp and persist the app probe independently so current probe results remain available during host sampling failure when the API and authentication dependencies are operational. Store UTC timestamps, show local time with a zone and leave gaps in charts. Keep 24 hours of host readings and app probe results and 90 days of audit events.
- Display connectivity and freshness first, then actionable warnings by severity. Show disconnection immediately. At 30 seconds without a fresh host sample, mark the host readings stale. Label historical values and distinguish unknown, stale, unavailable, failed and healthy states. A missing /srv volume must never show root capacity. Exclude bind mounts from totals.
- Check only the fixed loopback endpoint `http://127.0.0.1:8080/`. Require HTTP 200 and the `Flux Server` content marker. Enforce a two-second timeout and a bounded response size. Disable redirects and never forward credentials or accept a user-controlled target URL.
- Follow the approved v0.2 design. Use a warm neutral sidebar, four compact metric tiles, a wide monochrome square-cell chart, a narrow temperature panel and searchable system checks. Keep security events separate.
- At 960 px and below use a drawer. At 750 px and below use two columns of tiles, stacked charts and stacked check records. Preserve data at 360 px. Support both themes, visible focus, keyboard access, text status labels, accessible chart tables and 44 px touch targets.
- Test at 360, 768 and 1280 px. Include loading, empty, disconnected, stale, denied and recovery states. Record what was visually inspected. The product owner provides the private approved reference during P03-S04 visual verification. Keep it outside the public repository. Simulated DOM checks alone cannot establish visual fidelity.

## Verification and handoff

Use actual repository scripts and CI commands. During P03-S01 establish and document reproducible commands for setup, formatting, Go tests, frontend type checks and tests, production build and embedded asset verification. Use compatible toolchain versions locally and in CI. Use `npm.cmd` in Windows PowerShell without changing its execution policy. See the [verified development environment](README.md#verified-development-environment). Avoid inventing successful commands before the toolchain exists.

Use disposable databases and fixtures for destructive or failure tests. Never unmount live storage to simulate a missing disk. For an authorised pilot rollout, verify isolated restore and rollback first. Measure combined application and database usage for ten minutes with one idle viewer against the proposed 512 MiB and 5% of one CPU core targets.

Report the sprint ID, changes, commands run, outcomes, outstanding checks and any deviations. Include commit or pull request references only when they exist. Distinguish local results, CI results and live pilot evidence.
