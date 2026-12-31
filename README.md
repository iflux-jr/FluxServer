# FluxOS

FluxOS is a private server Control Center in development for Ubuntu. The first release will let one owner inspect resource usage, storage, power and application health from a desktop or phone. A Personal Desktop is planned for a later release.

**Status** · P03-S01 provides a local sign-in preview. The Go executable serves an embedded React UI on loopback. Credential fields and submission are disabled. There is no database, authentication, dashboard or host monitoring yet. Authentication is scheduled for P03-S03.

The first visit uses the system colour preference. Choosing a theme stores only `fluxos.theme` (`light` or `dark`) in the current browser origin. If storage is unavailable, the toggle still works for the current page.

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

Install Git, Go, Node.js and npm and make them available on `PATH`. Use the Go version in [go.mod](go.mod) and Node.js 26 with npm 11 as shown above. Windows PowerShell can run `npm.cmd` and `npx.cmd` without an execution policy change. Use `npm` and `npx` on Linux. Network access is needed to install dependencies and browser binaries.

## Install, develop and build

Start in the repository root. Run `ci` on a fresh checkout or after a lockfile change. The optional `dev` command starts Vite at <http://127.0.0.1:5173/> for frontend editing. Stop it with `Ctrl+C` before continuing.

For a production build, `build:app` generates the UI in `internal/web/dist/` first, then compiles Go into `bin/`. The build omits local paths and Git metadata so a source archive and a checkout can produce identical binaries. Run the resulting executable to verify the embedded assets and HTTP headers. It runs from any directory without Node.js, source files or a separate asset directory.

### Windows PowerShell

```powershell
npm.cmd --prefix apps/dashboard ci
# Optional frontend development server
npm.cmd --prefix apps/dashboard run dev
# Production build and local preview
npm.cmd --prefix apps/dashboard run build:app
.\bin\fluxos.exe
```

### Linux

```sh
npm --prefix apps/dashboard ci
# Optional frontend development server
npm --prefix apps/dashboard run dev
# Production build and local preview
npm --prefix apps/dashboard run build:app
./bin/fluxos
```

### Port and shutdown

Open <http://127.0.0.1:8090/> and use `Ctrl+C` to stop the foreground process. FluxOS binds only to `127.0.0.1`. To change the port, set `$env:FLUXOS_PORT = '8091'` before running the executable in PowerShell or use `FLUXOS_PORT=8091 ./bin/fluxos` on Linux. Then open <http://127.0.0.1:8091/>. Use a decimal integer from 1 through 65535. FluxOS reads the process environment directly. [.env.example](.env.example) documents the setting.

## Verification

After installation, run the following in PowerShell. On Linux replace `npm.cmd` with `npm`. Build first whenever Go needs the embedded files. An empty `gofmt -l` result means the Go files are formatted.

```powershell
npm.cmd --prefix apps/dashboard run format:check
npm.cmd --prefix apps/dashboard run typecheck
npm.cmd --prefix apps/dashboard test
npm.cmd --prefix apps/dashboard run build:app
gofmt -l cmd internal
go test ./...
go vet ./...
npm.cmd --prefix apps/dashboard run smoke
npm.cmd --prefix apps/dashboard audit
```

Run `go test -race ./...` on supported platforms with cgo and a compatible C compiler. The smoke check copies just the executable to a temporary directory, starts it on an available loopback port, compares the served bytes and media types with the build, and checks missing routes.

### Browser checks

Install the Playwright browsers once and repeat after Playwright upgrades. Run these commands from the repository root after `build:app`.

```powershell
Push-Location apps/dashboard
npx.cmd --no-install playwright install chromium firefox webkit
Pop-Location
npm.cmd --prefix apps/dashboard run test:browser
```

```sh
(cd apps/dashboard && npx --no-install playwright install chromium firefox webkit)
npm --prefix apps/dashboard run test:browser
```

Playwright starts its own embedded preview on port 18090 and writes local screenshots to `artifacts/playwright/`. The supported minimum width is 360 px. The 320 px case is exploratory. The [Linux workflow](.github/workflows/verify.yml) runs build, test, race, vet, smoke and Chromium checks for pushes and pull requests.

## Troubleshooting

- **Missing embedded files** · For `pattern all:dist: no matching files found`, run `build:app` before Go tests or vet. Rebuild after changing frontend files.
- **Address already in use** · Choose another free `FLUXOS_PORT` for the preview. Vite and Playwright need their own ports 5173 and 18090 respectively.
- **Windows executable locked** · Stop your running preview with `Ctrl+C` before rebuilding the same executable.
- **Go formatting on Windows** · A fresh checkout with CRLF line endings can cause `gofmt -l` to list unchanged files. On a clean checkout, run `gofmt -w cmd internal` once to restore LF endings, then repeat the check. Use `git diff` to review any changes.
- **Browser launch failure** · Check the Playwright installation above and any missing Linux system libraries reported by the launcher.

## Third-party notices

[Inter](https://github.com/rsms/inter) is copyright 2016 The Inter Project Authors. The [Fontsource Inter](https://fontsource.org/fonts/inter) variable font package supplies local WOFF2 files from Google Fonts under the [SIL Open Font License 1.1](apps/dashboard/licenses/Inter-OFL.txt). The FluxOS logo and pixel wave are local PNG assets. The preview makes no runtime CDN requests.

Vite generates `/assets/licenses.txt` in the embedded application with the Inter licence and MIT notices for React, React DOM and Scheduler. The [Go and Tailwind CSS notices](apps/dashboard/public/assets/notices.txt) are also embedded at `/assets/notices.txt`. Keep these notices with distributed builds.

See [contributing](CONTRIBUTING.md) and the [MIT licence](LICENSE).
