# Day 23 UI/UX brief — P1-08 Vet Finder Map / P1-09 Vet List

Updated: `2026-07-16`

## Intent and scope

- User problem: help a pet owner find, compare and open the most relevant veterinary clinic without losing search context while switching between map and list.
- Primary actions: search, filter/sort, use current location, switch map/list, select a clinic.
- Platform: Flutter mobile; primary proof at `390x844`, with map preview/bottom-sheet overflow checks at `360`, `412` and `430` representative widths.
- In scope: P1-08/P1-09 presentation, shared Vet Finder state, permission/error/map-unavailable fallback, focused widget/provider/golden evidence.
- Out of scope: Vet Detail/Write Review behavior and external call/directions integration owned by Day 24.

## IA and flow lock

- Preserve the existing PawMate shell and routes: `Home / Vet / Health / Rescue / Profile`, `/vets/map`, `/vets/list`, `/vets/:vetId`.
- No bottom-navigation destination, label, icon or route change.
- Flow: Home/Vet entry -> Map or List -> shared search/filter dataset -> marker/card -> existing Vet Detail route -> back to List with filter and scroll context preserved.
- Map search entry opens List without clearing shared filters; List map actions return to Map with the same dataset context.

## State matrix

| State | Map behavior | List behavior | Recovery |
|---|---|---|---|
| Default/success | Render map-ready markers and selected clinic preview | Render the same cached dataset and count | Marker/card opens the existing detail route |
| Loading | Non-blank progress surface; keep filters visible | Loading card/skeleton; cached results remain usable during refresh | Wait or keep browsing cached results |
| Empty (`ST-06`) | Keep center/filters; offer list fallback | Explain no match; preserve query/filter | Clear filters or switch view |
| API/network error (`ST-02`) | Keep recovery panel and list fallback | Keep cached results when available; otherwise retry state | Retry without clearing session |
| Permission denied (`ST-15`) | No nearby request; show enable-location and list fallback | Manual/search list remains usable | Retry permission or use List |
| Location service disabled | No nearby request; no crash | Manual/search list remains usable | Enable service or use List |
| Map unavailable (`ST-23`) | Replace failed tile surface with explicit fallback while keeping clinic data | List remains fully usable | Retry map or switch to List |
| Overflow/long text | Clinic preview and controls truncate/wrap without covering nav/CTA | Long clinic/address/services remain readable at compact and 1.3 text scale | Responsive constraints; no horizontal overflow |

## Primitive and component choices

- Keep platform/project primitives already in use: Flutter `TextField`, `PopupMenuButton`, `IconButton`, `InkWell`, `showModalBottomSheet`, `PawMateBottomNav` and PawMate state/token primitives.
- Keep the custom map canvas only because a map gesture surface has no equivalent standard form primitive; expose an explicit list fallback for accessibility and provider failure.
- Keep existing 48px filter controls instead of migrating to the 32px shared chip primitive because SRS requires a minimum 44px tap target.
- Reuse existing app tokens (`AppColors`, `AppSpacing`, `AppRadius`, `AppShadows`) and typography; add no new color, font or navigation token.

## Visual and motion intent

- Direction: warm, practical care interface using the existing PawMate terracotta/green system; standard mobile density with clear selected filters and readable clinic metadata.
- Map stays visually dominant; list optimizes scanability. No new gradient, card nesting or decorative asset is introduced.
- Existing short `AnimatedSwitcher` transition is retained; it becomes zero-duration when reduced motion is requested.

## Proof plan

- Provider/unit: shared filter/dataset/selected-clinic/scroll state; permission and map-unavailable transitions.
- Widget: search/filter/order, map-list switch, cached fallback, state CTAs, long Vietnamese text, 360/390/412/430 overflow and semantics/tap targets.
- Golden: P1-08 map and P1-09 list at `390x844`; map clinic bottom-sheet representative widths.
- Android/emulator: build/install/launch, mobile screenshots for Map/List and permission/map fallback where tooling permits.
- Source limitation: the spreadsheet runtime did not expose `@oai/artifact-tool`; SRS values are read from the repo-generated Phase 1 extraction and traceability CSV rather than direct workbook cells. The canonical workbook remains unchanged.
