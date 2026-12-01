# PawMate Phase 2 - Rescue-First SRS Ready Pack

Date: `2026-05-14`
Updated: `2026-05-18`
Design source: `Pawmate Desgin` / `PawMate Stitch Intake` / `Phase 2 Mobile Screens - v0.4 Editable Elements + Pixel Specs - FINAL` / section `143:10175`
Design system source: `docs/design/phase2_rescue_first_design_system.md`
Design handoff source: `docs/design/phase2_hifi_v04_editable_figma_handoff.md`

## 1. Purpose

Phase 2 expands PawMate from care management into rescue-first community workflows. The first product value is helping a pet owner create a calm, privacy-safe lost-pet alert, receive sightings, review rule-based match suggestions, and coordinate recovery.

This document is the SRS-ready breakdown for Phase 2. It follows the Phase 1 screen-based SRS pattern: each screen/flow has overview, pre-condition, trigger, business description, data/API intent, UI states, acceptance criteria, and QA notes.

## 2. Phase 2 Scope

In scope:
- Lost Pet / Rescue alert creation, map/list discovery, alert detail, sighting report, match review, and owner status management.
- Community feed as a supporting channel for rescue/adoption/knowledge content, not a broad social network.
- Adoption MVP with listing, detail, application, shelter/owner applicant management, and privacy rules.
- Context-bound chat for rescue/adoption coordination.
- Knowledge Hub with seeded article list/detail/search.
- Notification preferences for rescue, adoption, chat, and quiet-hours behavior.

Out of scope for Phase 2:
- Full AI vision identification as a required release feature.
- Marketplace, payment, booking, subscription, admin dashboard, public moderation console.
- Social login reactivation.
- Public exact-location sharing without owner consent.

## 3. Shared Design And UX Rules

- Typography: `Be Vietnam Pro` only for user-facing Vietnamese copy.
- Primary CTA: `#B54D1D` with white text.
- Decorative orange `#FF8A5B` is not allowed for white-text CTA.
- Bottom nav Phase 2: `Home`, `Vet`, `Health`, `Rescue`, `Profile`.
- Bottom nav icon lock: `Health` uses a heart icon; `Rescue` uses a dog emoji icon.
- Minimum tap target: `48dp`.
- Primary buttons must not wrap at large text.
- Dense cards must remain readable at device font scale `1.3`.
- Rescue tone must be urgent but calm. Use "có thể trùng" / "gợi ý trùng khớp", not definitive AI claims.
- Public rescue/adoption surfaces hide exact address and private contact unless owner explicitly opts in.

## 4. Screen-Based Requirements

### P2-01 - Rescue Home

Overview:
- Entry screen for rescue workflows and the active `Rescue` tab.
- Shows primary CTA to create a lost-pet alert, nearby active alerts, and user's own alert status.

Pre-conditions:
- User is authenticated.
- Location permission may be granted, denied, or not requested yet.
- Rescue feature flag is enabled.

Trigger:
- User taps `Rescue` in bottom navigation.
- User opens a rescue notification or feed card and returns to rescue home.

Business description:
- The screen prioritizes the owner's active rescue task and nearby alerts.
- Nearby alerts must use approximate location only.
- If location is denied, show city/district fallback and a clear CTA to enable location.

Data/API intent:
- `GET /rescue/alerts?near=me&radiusKm=...`
- `GET /rescue/alerts/mine`
- Response must include status, approximate distance, last seen time, pet summary, and unread sighting count.

States:
- Loading, empty nearby, active alert, no permission, offline/cache, error retry.

Acceptance criteria:
- User can reach create-alert flow in one tap.
- Active alert card shows status and latest sighting count.
- Long pet names and Vietnamese addresses do not break card layout.
- No exact address or private contact appears on nearby public alert cards.

### P2-02 - Create Lost Alert

Overview:
- Multi-step flow to create a lost-pet alert from an existing pet profile or quick pet entry.

Pre-conditions:
- User is authenticated.
- User may or may not have existing pets.

Trigger:
- User taps `Đăng tin tìm kiếm` from Rescue Home.

Business description:
- Step 1 selects/enters pet identity.
- Step 2 captures last seen location/time, radius, description, and photos.
- Step 3 confirms privacy/contact settings and publishes the alert.

Data/API intent:
- `POST /rescue/alerts`
- Payload includes `petId?`, `quickPet`, `lastSeenAt`, `lastSeenLocation`, `radiusKm`, `description`, `photoIds`, `contactPreference`, `privacyLevel`.
- Radius options: `1`, `3`, `5`, `10` km.
- Photo count: `1..5`.

States:
- No pet profile, photo upload pending/fail, location denied, invalid time, draft save fail, submit fail.

Acceptance criteria:
- User can create alert from existing pet.
- User without pets can create a quick alert without leaving flow.
- Required fields are clear.
- Public preview confirms approximate area and hidden contact behavior before publish.

### P2-03 - Lost Alert Detail

Overview:
- Source-of-truth detail page for one lost-pet alert.

Pre-conditions:
- User opens a valid alert.
- User may be owner or community viewer.

Trigger:
- Tap alert card from Rescue Home, Rescue Map, Community Feed, notification, or match review.

Business description:
- Owner sees full management controls.
- Community viewer sees public summary and sighting CTA.
- Owner can move status through `lost -> searching -> found -> reunited -> closed`.

Data/API intent:
- `GET /rescue/alerts/:id`
- `PATCH /rescue/alerts/:id/status`
- Owner response includes private fields and pending sightings.
- Public response excludes private contact and exact location.

States:
- Owner view, viewer view, closed alert, not found, permission denied, deleted/hidden.

Acceptance criteria:
- Owner-only controls are not visible to non-owner.
- Status changes are confirmed and reversible only where business rules allow.
- Viewer can report a sighting without seeing private owner details.

### P2-04 - Rescue Map

Overview:
- Map view for nearby lost-pet alerts and sighting locations.

Pre-conditions:
- User is authenticated.
- Map provider can load or fail.

Trigger:
- User taps map mode from Rescue Home or alert detail.

Business description:
- Map shows approximate alert area and sighting markers.
- Bottom sheet previews selected alert/sighting.
- Location denied state must still offer list fallback.

Data/API intent:
- `GET /rescue/alerts/nearby?lat=&lng=&radiusKm=&status=`
- `GET /rescue/alerts/:id/sightings`

States:
- Loading map, map unavailable, location denied, no nearby alerts, marker selected, bottom sheet expanded.

Acceptance criteria:
- Radius/filter chips are visible and tappable.
- Marker -> bottom sheet -> detail works.
- Exact last-seen point is not rendered publicly unless owner opts in.

### P2-05 - Report Sighting

Overview:
- Community user submits a possible sighting for a lost-pet alert.

Pre-conditions:
- User is authenticated.
- Target alert is active and not closed.

Trigger:
- User taps `Báo đã nhìn thấy` from alert detail, map bottom sheet, or feed card.

Business description:
- Report includes location, time, confidence, note, and optional photos.
- Reporter identity is not publicly shown.
- Owner receives in-app notification.

Data/API intent:
- `POST /rescue/alerts/:id/sightings`
- Payload: `seenAt`, `location`, `confidence`, `note`, `photoIds?`, `anonymousToPublic=true`.

States:
- Location denied, photo upload fail, duplicate recent report, alert closed, submit success.

Acceptance criteria:
- Required fields cannot be skipped.
- Reporter gets success confirmation.
- Owner sees pending sighting in alert detail and notification center.

### P2-06 - Match Review

Overview:
- Owner reviews rule-based match suggestions from sightings or other active alerts.

Pre-conditions:
- Owner has an active alert.
- At least one sighting or candidate exists.

Trigger:
- Owner opens match notification or alert detail match section.

Business description:
- Match score is deterministic and explainable.
- UI says `có thể trùng`, never claims AI certainty.
- Owner can confirm, reject, or start chat.

Data/API intent:
- `GET /rescue/matches?alertId=`
- `POST /rescue/matches/:id/resolve`
- Score inputs: species, breed/color/size overlap, distance, time recency, photo/manual description tags.

States:
- No matches, pending candidate, confirmed match, rejected match, stale candidate.

Acceptance criteria:
- Score reason is visible in plain language.
- Owner action updates match state.
- Rejecting a match does not delete the original sighting.

### P2-07 - Community Feed

Overview:
- Supporting feed for rescue alerts, adoption listings, care articles, and light community posts.

Pre-conditions:
- User is authenticated.

Trigger:
- User opens feed entry from Rescue Home or profile/community entry.

Business description:
- Rescue alert system posts appear in feed automatically.
- Community posts are text-first with optional image.
- Feed must not become a top-level broad social network in Phase 2.

Data/API intent:
- `GET /community/posts`
- `POST /community/posts`
- `POST /community/posts/:id/comments`
- `POST /community/posts/:id/reactions`
- `POST /community/posts/:id/report`

States:
- Feed loading, empty feed, filtered feed, post hidden, report success, comment fail.

Acceptance criteria:
- Rescue system post links to alert detail.
- Comment/report actions give clear feedback.
- Private rescue contact/address is not leaked into feed copy.

### P2-08 - Post, Comment, Report

Overview:
- Supporting interaction rules for community content.

Pre-conditions:
- User is authenticated.
- Target post exists and is visible.

Trigger:
- User creates post, comments, reacts, reports, hides, or opens moderation feedback.

Business description:
- Rate limits protect against spam.
- Reports are recorded without immediately deleting content unless threshold/manual moderation says so.
- User can hide a post locally.

Data/API intent:
- `POST /community/posts`
- `POST /community/posts/:id/comments`
- `POST /community/posts/:id/report`
- `PATCH /community/posts/:id/hide`

States:
- Empty comment, too long comment, rate-limited, reported already, hidden post.

Acceptance criteria:
- Duplicate rapid actions are blocked or safely ignored.
- Report copy is calm and clear.
- Hidden post does not disappear for other users unless moderated.

### P2-09 - Adoption List

Overview:
- List/grid for pets available for adoption.

Pre-conditions:
- User is authenticated.
- Adoption feature flag is enabled.

Trigger:
- User opens adoption filter from feed/rescue/community area.

Business description:
- Cards show pet summary, approximate location, health readiness, owner/shelter trust signal.
- Verified shelter is an admin/manual flag in Phase 2.

Data/API intent:
- `GET /adoptions?species=&location=&verifiedShelter=&status=open`

States:
- Loading, empty filter, no verified shelters, offline cache, application status summary.

Acceptance criteria:
- Listing cards fit long Vietnamese names and shelter names.
- Verified badge is only shown when backend flag is true.
- User can open detail and see application status if already applied.

### P2-10 - Adoption Detail + Apply

Overview:
- Detailed adoption listing and application submission.

Pre-conditions:
- User opens an open adoption listing.

Trigger:
- Tap listing card or notification.

Business description:
- Detail shows pet story, health status, requirements, location approximation, and owner/shelter profile.
- Apply flow captures applicant note, living condition, and contact preference.

Data/API intent:
- `GET /adoptions/:id`
- `POST /adoptions/:id/applications`

States:
- Already applied, listing paused/closed/adopted, apply fail, validation fail.

Acceptance criteria:
- Applicant list is not visible to public viewers.
- Apply CTA is hidden/disabled when listing is closed or user is owner.
- Submit success creates visible application status.

### P2-11 - Shelter Profile + Applicants

Overview:
- Owner/shelter manages adoption listing applicants.

Pre-conditions:
- User owns the adoption listing or is verified shelter account.

Trigger:
- Owner opens applicants from adoption detail or profile dashboard.

Business description:
- Applicants are private to listing owner/shelter.
- Owner can move application status through `submitted -> reviewing -> approved/rejected`.

Data/API intent:
- `GET /adoptions/:id/applications`
- `PATCH /adoption-applications/:id/status`

States:
- No applicants, applicant detail, approve/reject confirm, permission denied.

Acceptance criteria:
- Non-owner receives forbidden state/API error.
- Status changes notify applicant.
- Applicant private info is not rendered in public listing.

### P2-12 - Chat Inbox / Thread

Overview:
- Context-bound chat for rescue/adoption coordination.

Pre-conditions:
- User is authenticated.
- Thread participants are valid.

Trigger:
- User starts chat from sighting/match/adoption application or opens notification.

Business description:
- Chat is not a broad social inbox in Phase 2.
- Thread must show context banner for rescue/adoption source.
- MVP transport can be HTTP with polling; WebSocket is not release-critical.

Data/API intent:
- `GET /chat/threads`
- `POST /chat/threads`
- `GET /chat/threads/:id/messages`
- `POST /chat/threads/:id/messages`
- `POST /chat/threads/:id/report`

States:
- Empty thread, sending, send fail, blocked participant, reported thread, keyboard open.

Acceptance criteria:
- Only participants can read/send.
- Input remains visible with keyboard open.
- Block/report path is visible and does not expose private data.

### P2-13 - Knowledge Hub

Overview:
- Seeded article list/detail/search for care, rescue, and adoption education.

Pre-conditions:
- User is authenticated or app permits read-only educational content.

Trigger:
- User opens Knowledge Hub from feed/profile/contextual article link.

Business description:
- Content is backend-seeded.
- No public article authoring UI in Phase 2.
- Rescue/adoption screens can link to relevant articles.

Data/API intent:
- `GET /knowledge/articles`
- `GET /knowledge/articles/:slug`

States:
- Loading, empty category, search no result, offline fallback, article not found.

Acceptance criteria:
- Article cards are scannable and accessible.
- Search/filter does not break layout with Vietnamese titles.
- Article detail renders without external webview dependency.

### P2-14 - Notification Preferences

Overview:
- User controls Phase 2 notification types and quiet hours.

Pre-conditions:
- User is authenticated.

Trigger:
- User opens notification settings from profile or notification center.

Business description:
- User can toggle rescue nearby alerts, own-alert sightings, chat, adoption updates, knowledge updates.
- Quiet hours suppress non-critical notifications.
- Build/workflow email spam policy remains unrelated and must not be reintroduced.

Data/API intent:
- `GET /notifications/preferences`
- `PUT /notifications/preferences`

States:
- Save success, save fail, push permission denied, quiet hours invalid.

Acceptance criteria:
- Preferences persist and reflect after refresh.
- Rescue owner-critical updates remain clearly explained if quiet-hours exceptions exist.
- Settings screen has no wrapped toggles or clipped labels at font scale `1.3`.

### P2-15 - Profile Privacy / Safety Controls

Overview:
- Profile area controls public rescue/adoption identity, blocked users, and safety preferences.

Pre-conditions:
- User is authenticated.

Trigger:
- User opens privacy/safety from Profile or rescue/adoption settings.

Business description:
- User chooses display name, contact sharing, blocked users, and report history where supported.
- Default must be privacy-safe.

Data/API intent:
- `GET /profile/privacy`
- `PUT /profile/privacy`
- `GET /profile/blocked-users`
- `POST /profile/blocked-users`
- `DELETE /profile/blocked-users/:id`

States:
- Empty blocked list, save fail, unblock confirm, invalid display name.

Acceptance criteria:
- Defaults do not expose phone/email publicly.
- Blocked user cannot start or continue chat.
- Privacy copy is plain Vietnamese and not buried in legal-style text.

## 5. Phase 2 Day Breakdown

### P2-D1 - Rescue Foundation

Tasks:
- Create SRS sheets for P2-01 to P2-03.
- Design review for Rescue Home, Create Lost Alert, Lost Alert Detail.
- Backend data model draft for rescue alert and alert status.
- Mobile skeleton for rescue tab and create-alert flow.
- QA testcase draft for create alert and owner/non-owner detail split.

Exit gate:
- Rescue owner flow is specified end-to-end.
- Privacy rules are explicit.
- No design ambiguity remains for primary rescue screens.

### P2-D2 - Sightings, Match, Map

Tasks:
- Create SRS sheets for P2-04 to P2-06.
- Define sighting and match state machine.
- Specify approximate map display and denied-location behavior.
- Draft backend contract for sightings and rule-based matches.
- Draft large-text QA scenarios for map bottom sheet and match cards.

Exit gate:
- Sighting -> owner review -> match resolution is testable.
- Rule-based matching is explainable and not marketed as certain AI.

### P2-D3 - Community Feed Support

Tasks:
- Create SRS sheets for P2-07 to P2-08.
- Define system rescue post, community post, comment, reaction, report, hide.
- Specify spam/rate-limit UX and report feedback.
- Design feed variants for rescue/adoption/article cards.

Exit gate:
- Feed supports Phase 2 workflows without becoming broad social scope.
- No private rescue/adoption data leaks through feed.

### P2-D4 - Adoption MVP

Tasks:
- Create SRS sheets for P2-09 to P2-11.
- Define adoption listing and application status.
- Specify shelter profile and verified badge source.
- Design applicant privacy state.

Exit gate:
- Adoption list/detail/apply/applicant flows are implementation-ready.
- Owner/applicant/public permissions are explicit.

### P2-D5 - Chat, Knowledge, Notifications, Closed Beta Gate

Tasks:
- Create SRS sheets for P2-12 to P2-15.
- Specify context-bound chat and keyboard-open behavior.
- Specify Knowledge Hub list/detail/search.
- Specify notification preferences and quiet hours.
- Build final Phase 2 QA matrix and Closed Beta go/no-go checklist.

Exit gate:
- Phase 2 SRS is complete enough for dev and QA.
- All new screens map to Figma frames and design system rules.

## 6. Initial QA Matrix

| Area | Critical scenarios |
| --- | --- |
| Rescue alert | Create from existing pet, create quick pet, publish, owner status update, non-owner public view |
| Privacy | Public cards hide exact address/contact, owner view shows private data, notification copy does not leak private fields |
| Sightings | Submit sighting, owner verifies/rejects, duplicate/rate-limit handling, closed alert handling |
| Match | Score reason visible, owner confirms/rejects, rejected match does not delete sighting |
| Map | Marker selection, bottom sheet, denied location, empty radius, offline/map fail |
| Community | Rescue system post, comment, report, hide, rate limit |
| Adoption | Listing filters, detail, apply, applicant owner-only view, listing closed state |
| Chat | Participant-only access, send/retry, block/report, keyboard-open input |
| Knowledge | List, category, search, detail, no-result, offline fallback |
| Notifications | Preference save, quiet hours, deep link to alert/chat/adoption |
| Accessibility | Large text `1.3`, 48dp tap targets, no CTA wrap, no clipped Vietnamese copy |

## 7. Open Decisions

- Whether public users can view rescue alerts without logging in. Default: authenticated only for Phase 2.
- Whether exact owner contact can ever be shown publicly. Default: never public; use in-app chat/contact preference.
- Whether push notification is required for Closed Beta. Default: in-app notification is required; push is optional until signing/push setup is proven.
- Whether chat polling interval is configurable. Default: `10s` MVP polling unless backend/WebSocket becomes ready.
