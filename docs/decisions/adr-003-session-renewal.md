# ADR-003 — Explicit session renewal

**Status** · Accepted

**Date** · 30 December 2026

## Context

The browser needs reliable expiry information and a way to renew an active session on deliberate interaction while keeping background traffic from extending it.

## Decision

Authenticated `GET /api/v1/session` returns server time, idle expiry and absolute expiry. It never renews the session. `POST /api/v1/session/refresh` renews idle time only on explicit user interaction, with authentication, origin validation and CSRF protection. Expired or revoked sessions cannot be renewed. GET requests, background polling, telemetry, automatic retries and SSE do not extend session lifetime.

## Consequences

Keep the 30-minute idle limit and the fixed 12-hour absolute deadline. Use server time and expiry metadata to warn two minutes before idle expiry and offer a deliberate refresh. Check both deadlines and revocation when handling renewal. Return session metadata with `Cache-Control: no-store`.

## Related requirements

- F02 in the [product requirements](../product/requirements.md#3-required-behaviour-and-acceptance-tests).
- S03 and S04 in the [security acceptance tests](../security/security.md#7-evidence-required-before-release).
- [Browser contract](../architecture/system.md#4-browser-contract) and [session lifecycle](../security/security.md#4-session-lifecycle).
