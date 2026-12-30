# FluxOS

FluxOS is a planned private server Control Center for Ubuntu. The first release will let one owner inspect resource usage, storage, power and application health from a desktop or phone. A Personal Desktop is planned for a later release.

**Status** · The design is approved. This baseline contains documentation only. The next implementation milestone is a local sign-in preview with disabled credentials.

## Approved design and development plan

| ID | Document | Purpose |
|---|---|---|
| P02-S01 | [Product requirements](docs/product/requirements.md) | Pilot scope and functional tests |
| P02-S02 | [System architecture](docs/architecture/system.md) | Go service, embedded React UI and live events |
| P02-S03 | [Security policy](docs/security/security.md) | Access, recovery and security tests |
| P02-S04 | [Database design](docs/architecture/database.md) | PostgreSQL schema and transactions |
| P02-S05 | [Control Center design](docs/design/control-center.md) | Desktop and mobile layouts |
| P02-S06 | [Roadmap](docs/roadmap/roadmap.md) | Sprint order and release evidence |
| P02-S07 | [Contributor instructions](AGENTS.md) | Engineering constraints |
| P02-S08 | [First implementation brief](docs/prompts/p03-s01.md) | P03-S01 build and verification |

## Architecture decisions

| ID | Record |
|---|---|
| ADR-001 | [PostgreSQL as the pilot database](docs/decisions/adr-001-postgresql.md) |
| ADR-002 | [Separation of database identities](docs/decisions/adr-002-database-identities.md) |
| ADR-003 | [Explicit session renewal](docs/decisions/adr-003-session-renewal.md) |
| ADR-004 | [Independent health check persistence](docs/decisions/adr-004-independent-health-checks.md) |

## Verified development environment

| Tool | Verified version | Windows PowerShell check |
|---|---|---|
| Go | 1.27.5 | `go version` |
| Node.js | 26.14.0 | `node --version` |
| npm | 11.21.3 | `npm.cmd --version` |

Use `npm.cmd` for npm commands on Windows PowerShell without changing the execution policy. Use `npm` on Linux. Use compatible toolchain versions for local development and CI. The implementation sprint records the versions used for the build and CI workflow.

See [contributing](CONTRIBUTING.md) and the [MIT licence](LICENSE).
