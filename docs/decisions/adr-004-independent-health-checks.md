# ADR-004 — Independent health check persistence

**Status** · Accepted

**Date** · 30 December 2026

## Context

The Control Center must distinguish a welcome app failure from a host sampling outage. A probe result tied to a host sample cannot be recorded during a sampling outage.

## Decision

Schedule the fixed welcome app probe separately from host sampling. Persist its outcomes with their own UTC timestamps and no host sample foreign key. Select and publish the latest probe result independently. While the API and authentication dependencies are operational, continue exposing probe results when host sampling fails.

## Consequences

Retain probe results and host readings for 24 hours using their own timestamps. Use each source's own freshness state. Distinguish unknown, stale, unavailable, failed and healthy states, and mark historical observations. Test an app outage, a host sampler outage and independent expiry.

## Related requirements

- F05 and F06 in the [product requirements](../product/requirements.md#3-required-behaviour-and-acceptance-tests).
- [Collection and storage](../architecture/system.md#3-data-collection-and-storage), [browser contract](../architecture/system.md#4-browser-contract) and [logical schema](../architecture/database.md#2-logical-schema).
