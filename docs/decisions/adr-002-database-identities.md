# ADR-002 — Separation of database identities

**Status** · Accepted

**Date** · 30 December 2026

## Context

The web service, local owner administration, schema changes and record expiry have different trust and access requirements.

## Decision

Use four least-privilege database identities. Runtime uses scoped application access. Host administration handles owner setup and recovery. Migration owns the schema and applies reviewed changes. Maintenance executes bounded record expiry. Migration and maintenance have separate credentials. The web service receives only runtime credentials.

## Consequences

P03-S02 needs explicit grants and role isolation tests. Maintenance cannot run migrations, and runtime cannot edit grants, change owner credentials or delete audit history. Operational configuration must keep the four identities separate.

## Related requirements

- F01 and F08 in the [product requirements](../product/requirements.md#3-required-behaviour-and-acceptance-tests).
- S01 and S07 in the [security acceptance tests](../security/security.md#7-evidence-required-before-release).
- [Database permissions](../architecture/database.md#4-permissions-and-maintenance).
