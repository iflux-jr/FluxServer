# ADR-001 — PostgreSQL as the pilot database

**Status** · Accepted

**Date** · 30 December 2026

## Context

FluxOS needs durable owner, session, audit and telemetry storage for one Ubuntu host. Earlier planning left open whether pilot resource measurements would reopen the database choice.

## Decision

Use local PostgreSQL on the system volume for the pilot. Use the combined application and database measurements to guide optimisation. Changing database technology requires a separate architectural review.

## Consequences

Plan, implement and verify PostgreSQL migrations and privileges in P03-S02. Measure the database alongside the Go service during the private pilot. Keeping the database on the system volume supports reporting when the application volume is missing and Ubuntu remains running.

## Related requirements

- F01, F04, F08 and F09 in the [product requirements](../product/requirements.md#3-required-behaviour-and-acceptance-tests).
- [Database placement](../architecture/database.md#1-scope-and-placement) and [pilot release evidence](../architecture/system.md#7-release-evidence).
