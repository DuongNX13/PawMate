# Day 83 — App shell and deterministic foundation contract

## Intent and IA

- Preserve the five-destination shell: Home / Vet / Health / Rescue / Profile.
- Do not alter routes, feature behavior, visual navigation geometry or repo icon assets.
- Main and important-detail screens use `PawMateResponsiveFrame`; supporting flows use
  `PawMateScaledFrame` without a transform-based blind scale.

## Safe area and fixed actions

- The page body owns top/bottom system insets only when no app bar/footer owns them.
- A fixed CTA above bottom navigation must not consume the physical bottom inset; the
  bottom navigation is the sole owner of that inset.
- A fixed CTA without bottom navigation remains safe above the home indicator.
- IME lifting remains owned by `PawMateFixedCtaBar`.

## Adaptive surfaces

- Back, dialog, date/time picker and action sheet use the existing platform-adaptive
  project primitives for Android and iOS.
- All icon-only actions retain an accessible Vietnamese label and a 48dp target.

## Deterministic golden environment

- Locale: `vi_VN`; 24-hour clock enabled.
- Fixed clock: `2026-08-27T09:41:00+07:00`; timezone label: `Asia/Bangkok`.
- Seed: `830083`; network/location/map are fake deterministic services.
- Animations and accessibility navigation transitions are disabled in the harness.
- Be Vietnam Pro and Material Icons are loaded before capture.

## Proof boundary

- Day 83 proves shared infrastructure and component goldens only.
- Screen-by-screen parity and device accessibility execution remain later roadmap lanes.
- Hosted iOS compile/render is not claimed from the Windows lane.
