# PawMate v0.12 Phase-1 Aligned Visual Refresh

Use this design system for a new PawMate mobile UI refresh. It borrows the warm pet-companion visual quality from the current Stitch project but must preserve PawMate's existing Flutter app shell and product IA.

## Hard Product Constraints
- Bottom nav must remain exactly: Home / Vet / Health / Rescue / Profile.
- Do not introduce or rename nav items to Trang chu / Suc khoe / Nhan nuoi / Khan cap.
- Do not replace Rescue with Emergency. Emergency vet can appear only under Vet context, never as primary nav.
- Do not add a new Home Dashboard for Phase 2 Rescue work.
- Health icon remains heart semantics; Rescue icon remains pet/dog/paw semantics.
- Adoption is a support flow, not a first-class bottom nav tab.

## Visual Direction
- Mobile frame: 390x844 logical size, optimized for Flutter implementation.
- Background: warm ivory #FBF9F7.
- Cards: white or very warm surface, 16px radius, subtle warm shadow, sparse border only where needed.
- Primary action: PawMate accessible rescue orange #B54D1D.
- Secondary health/success surfaces: sage green #476550 and soft green tints.
- Adoption/support accents: terracotta #9F402D, visually separate from Rescue warning orange.
- Use real pet imagery or clear pet avatars where image content matters; avoid generic blobs.
- Keep text readable in Vietnamese; no clipped labels; no negative letter spacing.

## Typography
- Use Be Vietnam Pro for headline/body UI to align with the current Flutter app.
- Use Inter only for dense technical labels, timestamps, counters, or tiny badges.
- Mobile type scale: H1 28/36, H2 24/32, H3 20/28, Body 16/24, Label 14/20, Caption 12/18.

## Component Rules
- Top-level screens may show bottom nav.
- Detail, form, comment, map picker, and status-update task screens should hide bottom nav unless explicitly top-level.
- Fixed bottom CTAs are allowed on form/detail task screens; they must not cover content.
- Back buttons must be 44x44 minimum, visible, and aligned with title.
- Buttons must have consistent height, border radius, border/shadow states, disabled state, and clear primary/secondary hierarchy.

## Rescue Rules
- Rescue Home: dominant compact lost-pet list with up to 5 cases; each row shows pet name, breed/species, lost area/distance/time, status column on the right. Status text must be Chua thay or Da thay in Vietnamese with correct accents in visible UI: Chưa thấy / Đã thấy.
- Rescue Home: primary action is Bao mat / Báo mất; no Bao thay / Báo thấy button on home.
- Map preview is tappable; do not show visible Mo map / Mở map text.
- Create Lost Alert: normal form with photo/video upload tile, pet name, species, breed/color, map picker for lost location, lost time as hh:mm dd/mm/yyyy, contact privacy note.
- Case Detail: show all data from the form, latest community evidence, map preview, owner-only status panel. Only owner can change Chưa thấy to Đã thấy.
- Comment screen: allow text, image, video only; no separate location button.

## States And Proof
Every generated screen should account for default, loading, empty, error/offline, permission denied, disabled CTA, long Vietnamese text, and long pet/location names. Prefer explicit inline state samples or small state strips when the main screen would otherwise hide state behavior.