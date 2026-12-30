# FluxOS product requirements

**P02-S01 · Approved product scope · 30 December 2026**
**First release** v0.1.0 · **Pilot** Flux Server

## 1. Product direction

FluxOS will combine personal cloud storage and professional application hosting in one open-source environment. Everyday users should reach their files and apps without navigating server settings. Administrators should be able to inspect and manage the host from the same interface, subject to permissions.

The agreed direction includes multiple users, roles, storage quotas and an eventual bootable installer. The first deployment runs on Ubuntu Server. The repository uses the MIT licence. See the architecture for the approved stack. Release dates remain open.

### Approved interface direction

Build the Control Center first. The owner lands on a monitoring overview after sign-in. A later Personal Desktop will open files, media and apps. Both experiences share sign-in, permissions, notifications and design conventions. Access to administrative data depends on permissions regardless of which screen a person opens.

## 2. First release scope

**User story** — Away from home, the owner opens FluxOS on a phone and checks whether the server is reporting fresh data, whether the welcome app responds and how much application storage remains. If something fails, the dashboard identifies what it can still measure.

Start with one owner and read-only infrastructure monitoring. Keep the existing welcome app as a test service. The dashboard must continue to work when that service stops. Leave the working HTTPS route in place until the replacement has been tested and a rollback is documented.

## 3. Required behaviour and acceptance tests

| ID | Requirement | How to verify |
|---|---|---|
| F01 | Create the first owner through an explicit local setup step. Disable public registration. | A second setup attempt cannot take ownership. A new browser sees a sign-in screen without server data. |
| F02 | Require an authenticated session for dashboard data, history and live updates. Renew idle time only on an explicit authenticated refresh. | Direct anonymous API requests fail. Metadata reads and background traffic leave expiry unchanged. A valid refresh extends idle time within the absolute deadline. Signing out invalidates the session and ends live updates in other tabs. |
| F03 | Show hostname, uptime, CPU use, available memory, swap and last successful sample time. | Compare a sample with host readings taken at the same time. Label load average separately if shown. |
| F04 | Show system and application storage separately. | Compare with the host filesystem list. Exclude Docker bind mount entries so each underlying filesystem is counted once. A missing /srv mount triggers a warning and never displays root capacity as application space. |
| F05 | Schedule, timestamp and store welcome app probe results independently of host metrics. | Only HTTP 200 with the `Flux Server` marker from the [fixed probe](../architecture/system.md#3-data-collection-and-storage) passes. Non-200 responses, missing markers, timeouts and oversized responses affect only this check. While host sampling is stopped, the current probe result remains visible and continues to update if the API and authentication dependencies are operational. |
| F06 | Distinguish unknown, stale, unavailable, failed and healthy states. Label historical readings separately from current verified readings. | Interrupt host collection. Keep the last sample with its timestamp, mark it stale within 30 seconds and recover automatically after a fresh sample. Confirm that host and probe freshness are evaluated independently and that a stale result cannot appear as a current healthy reading. |
| F07 | Show AC power, battery level and temperature where available. | Unavailable readings show “Unavailable”. Missing sensors never produce a false zero or a shutdown action. |
| F08 | Record successful and failed sign-ins, sign-outs and owner recovery. | Review timestamps and outcomes. Passwords, session tokens and recovery secrets must never appear in logs. |
| F09 | Recover after a normal host restart. | Verify storage mounts, sign in through private HTTPS and observe a fresh sample without manually starting services. |

## 4. Interface and operating limits

- Display connectivity and data freshness first, then actionable warnings ordered by severity. Label historical values with their timestamps. Follow with current readings and details on demand.
- Use compact typography, restrained colours and explicit status labels. Support keyboard navigation, light and dark themes, and a 360 px mobile viewport without horizontal page scrolling.
- Start with a five-second sampling interval and a rolling 24-hour history. Show gaps across downtime. Collect once per host regardless of open tabs.
- Proposed pilot budget for FluxOS and its supporting services combined is 512 MiB of steady-state memory and 5% of one CPU core on average during a ten-minute, one-viewer idle test. Measure before adopting these as release limits.

## 5. Access and recovery

Keep the pilot private through Tailscale HTTPS. Require a separate FluxOS sign-in. Run the web process without root privileges, shell execution or Docker socket access. Limit collection to the named readings and a fixed application endpoint. Use server-side permissions and stable user IDs from the first release.

Before rollout, test owner recovery from the local console, preserve key-based SSH access and verify a rollback to the welcome page. Before storing irreplaceable files, restore a sample from an off-device backup and investigate any recurring unexpected reboots.

## 6. Later releases

| Capability | Dependency |
|---|---|
| Shared accounts, personal files and quotas | Enforce ownership and isolation, test backup and restore before sharing real data. |
| Container controls, app deployment and databases | Define narrowly authorised operations, audit actions and test rollback. |
| Domains and public hosting | Require explicit opt-in per service and keep administration private. |
| Marketplace and installer | Validate reproducible installation, upgrades and recovery on a second machine. |

No file uploads, terminal, power controls, deployments or public endpoints are planned for v0.1.0.

## 7. Release criteria

Verify F01–F09, record resource measurements and document open pilot risks. Keep site-specific operational evidence private.
