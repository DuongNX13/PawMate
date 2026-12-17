# PawMate design tokens and primitives v2 — Chocomint

This append-only contract is the implementation source for change control
`UI-CC-2026-07-20`. The historical Day 9 v1 contract remains unchanged.

## Source and scope

- Figma full flow `442:2`; responsive core `444:3050`; rollback `447:4266`.
- Existing IA stays `Home / Vet / Health / Rescue / Profile`.
- Shared Flutter primitives remain the only implementation path for buttons,
  fields, cards, chips, fixed CTA, app bar, state view, and bottom navigation.

## Color mapping

| Semantic role | Token | Value |
|---|---|---|
| Primary action / active nav | Deep Green | `#2D6A4F` |
| Main text / neutral icon | Brown | `#5C3C25` |
| Canvas / soft background | Light Beige | `#E9F5DB` |
| Soft selection / success support | Mint | `#95D5B2` |
| Card / text on dark | White | `#FFFFFF` |

White must not be used for readable content on Mint. Brown/Mint,
Brown/Light Beige, White/Deep Green, White/Brown, and Deep Green/Light Beige
meet the locked contrast checks.

## Type and density

All visible copy uses Be Vietnam Pro. Page 28/36 Bold, section 20/28 Bold,
app bar 18/24 Semibold, card 16/24 Semibold, body 14/20, meta 12/16,
normal button 16/24 Semibold, compact action 14/20 Semibold, field 16/24,
compact card/meta/link/chip 12/16, 10/15, 11/16, and 10/15. Nav labels remain
13/18 Medium or Semibold when active.

Bottom-nav shell is 70 px, active pill 68 px, icon 28 px. Buttons, fields,
icon buttons, nav items, and interactive chip wrappers remain at least 48 px;
the chip itself may visually remain 32 px.

## State and proof contract

Every owning screen must preserve default, loading, empty, error, success,
disabled, permission, offline/stale, and overflow/long-copy behavior where
applicable. Screenshot fidelity alone is insufficient: each wave requires
focused widget/semantics tests, golden compare at 390 plus 360/412/430,
`flutter analyze`, and module/integration gates before sign-off.
