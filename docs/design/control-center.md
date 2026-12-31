# FluxOS Control Center · P02-S05 design revision

**v0.2 · 30 December 2026 · Desktop and mobile design approved · Implementation tests pending**

This revision replaces the visual layout in v0.1. Retain the approved security, monitoring and accessibility requirements. The product owner will provide the approved private reference during P03-S04 visual verification. Keep private reference imagery and private demonstration data outside the public repository.

## Desktop

Preserve the reference’s horizontal rhythm. Use a warm off-white rail of 216 px, a host switcher area, grouped outline navigation, and an owner summary anchored low. Use one host in the pilot. Keep the main canvas white with a thin header, breadcrumb, global search, theme toggle and avatar. Use the full viewport without a decorative outer frame.

Place the greeting opposite range, date and CSV controls. Use four equal summary tiles with inset white faces, monospace labels, bold numerical readings and subdued footers. Replace commercial metrics with CPU, memory, application storage and uptime. The miniature bars are decorative in the preview. Derive real trends from samples or omit them in production.

Use a roughly 68/32 chart split. The main chart uses closely spaced black square cells over a faint grid. Show percentage units and an inspectable timestamp. The temperature panel uses thin dark columns, power status and battery level. Below both panels, show component, reading, details, status and sample time. The status table is distinct from the security audit log.

## Phone and tablet

At 960 px and below, replace the rail with a drawer. Keep the header controls accessible. At 750 px and below, wrap the greeting and actions, place metrics in a 2 × 2 grid and stack the main chart above temperature. Reduce chart density and support tap inspection. Each check becomes a stacked record with its own status and time. Preserve all data without horizontal page scrolling. Keep both themes available at every width.

## Production handoff

Use Inter, tabular figures, compact 12–14 px body labels, thin neutral borders, subtle inset shadows and rounded corners of 6–10 px. Use a restrained green for confirmed success. Pair every status colour with text. Include accessible chart tables, 44 px touch targets and visible focus.

Above the tiles, show connectivity and freshness first, then actionable warnings ordered by severity. Show host and app probe timestamps separately. Label historical values and distinguish unknown, stale, unavailable, failed and healthy states. Keep outages as gaps. Warn two minutes before idle session expiry and provide an explicit refresh action under the [session policy](../security/security.md#4-session-lifecycle).

A production export requires monitoring.read and must exclude authentication records and secrets. Test the implemented React interface on desktop, touch devices and keyboard before releasing the implementation.
