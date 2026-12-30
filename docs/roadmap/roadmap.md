# FluxOS development roadmap

**P02-S06 · Approved sprint plan · 30 December 2026**
**Target** v0.1.0 · **Repository** [iflux-jr/FluxServer](https://github.com/iflux-jr/FluxServer)

## First release

The owner signs in over private HTTPS, sees fresh host readings, distinguishes an application outage from lost telemetry and inspects up to 24 hours of history from a desktop or phone. The pilot manages access to monitoring. Shell access, power controls, deployments, additional accounts and the Personal Desktop remain outside this release.

## Phase 02 · Planning handoff

The product requirements, architecture, security policy, database design and responsive interface are approved. Use P02-S05 v0.2 for layout and keep the approved authentication and failure states. The product owner will provide the approved private reference during P03-S04 visual verification. Keep private visual reference material outside the public repository.

P02-S07 defines repository instructions in AGENTS.md. P02-S08 turns the approved plan into an implementation prompt for the first sprint. Keep private host details, personal data, original reference imagery, credentials and local configuration out of the public repository.

## Phase 03 · Foundation and Control Center

| Sprint | Deliverable | Completion evidence |
|---|---|---|
| P03-S01 | Reproducible development setup with Go, React, TypeScript, Vite and Tailwind. Embed the built UI in Go. Provide synthetic fixtures and a sample configuration. | A clean checkout builds on the documented Windows development path and Linux CI with compatible toolchains. Tests and type checks pass. The executable serves a sign-in shell on loopback without exposing host data. See [verified tooling](../../README.md#verified-development-environment). |
| P03-S02 | Approved PostgreSQL schema and migrations, four separate least-privilege database identities, one-time owner setup and recovery commands. | Fresh and upgraded test databases pass. Concurrent setup produces exactly one owner. The runtime cannot grant permissions, change credentials or delete audit history. Maintenance cannot apply migrations. F01, S01, S07. |
| P03-S03 | Sign-in, throttling, session metadata and explicit renewal, permission checks and audit records. | Test anonymous and forbidden requests, login throttling, two-tab logout, 30-minute idle and 12-hour absolute expiry, the two-minute idle warning, allowed and rejected refreshes, recovery across devices and audit failure during revocation. F02, F08, S02–S05, S08. |
| P03-S04 | Responsive dashboard against a typed fixture API, with Overview, History, audit log, drawer, owner menu and both themes. | Compare screenshots at 360, 768 and 1280 px against the approved reference. Test keyboard and touch, search, stacked records, chart tables and loading, empty and error states. Clearly mark demo mode. |

**Milestone** — Demonstrate an authenticated Control Center on desktop and phone using fixtures. No live server changes are needed for this milestone.

## Phase 04 · Monitoring and private pilot

| Sprint | Deliverable | Completion evidence |
|---|---|---|
| P04-S01 | One five-second host sampler, volume identity checks, power sensors and the fixed welcome probe on a separate schedule with its own timestamps. | Compare readings with Ubuntu. Simulate missing /srv and peripheral batteries. Check the probe's HTTP 200 and marker requirement, size limit, timeout and redirect denial. Stop the sampler and confirm the probe keeps producing results. Verify the sampler continues without Docker. F03–F05, F07. |
| P04-S02 | Persist host samples and app probe results independently, serve history and live events, and enforce retention and access checks. | Verify 17,280 scheduled host samples per uninterrupted day, gaps after outages, independent 24-hour host and probe retention and 90-day audit retention. Stop host sampling and verify current probe data remains available while the API and authentication dependencies are operational. Test reconnects, database loss and stream revocation. F02, F05, F06, F08, S03–S06. |
| P04-S03 | Replace fixtures with live data. Connect range selection, chart inspection, search and monitoring-only CSV export. | Select 1, 6 and 24 hours on desktop and phone. Lead with connectivity and freshness, then warnings by severity. Mark host readings stale within 30 seconds, recover without reloading and distinguish historical readings from current verified results. Ensure exports require monitoring.read and contain no audit data. F03–F08. |
| P04-S04 | Stage the unprivileged systemd service behind private HTTPS, rehearse rollback and verify restart recovery. | Keep SSH and the welcome route available. Test Windows and Android, including mobile data. Restore a backup in isolation. Record memory and CPU measurements. Confirm a normal reboot restores fresh samples. F09, S06–S07. |

## Release decision

- Record each sprint’s changes, test results, remaining issues and relevant commit. Keep screenshots and logs free of personal or infrastructure details.
- Recheck all nine functional requirements and eight security tests against the release candidate. Include simultaneous tabs, a second device and simulated battery conditions. Verify only one collector runs.
- Measure application and PostgreSQL usage together for ten minutes with one idle viewer. Compare with the proposed 512 MiB and 5% of one CPU core targets. Document deviations and optimise as needed. A change from the approved PostgreSQL database requires a separate architectural review.
- Before changing the existing HTTPS route, verify owner recovery and demonstrate rollback. On failure, restore the welcome route and revoke staging sessions. Keep new deployments private.
- Keep host stability and battery shutdown evidence in private pilot records. Resolve recurring instability and verify off-device recovery before trusting this host with irreplaceable files.

## After v0.1.0

Prioritise personal storage and the Personal Desktop next, with ownership checks, quotas and tested restores. Then introduce container controls, deployment and database management behind a separately reviewed privileged agent. Follow with network management, multi-user administration, a marketplace and eventually a bootable installer.

Sprint numbers express dependencies. No dates or development velocity have been assumed.
