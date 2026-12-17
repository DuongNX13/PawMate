# Day 132 — Private chat media access contract

Status: **LOCKED_FOR_LOCAL_IMPLEMENTATION**  
Decision: `DEC-02`  
Scope: `adoption_chat` media only. Public pet, Rescue, review and adoption-listing imagery is not reclassified.

## Audience and capability split

| Operation | Required identity and relationship | Result |
|---|---|---|
| Request upload | Authenticated current participant of the explicit `threadId`; ticket is bound to owner and thread | Short-lived private staging upload capability only |
| Complete upload | Same owner and media ID; current thread membership is rechecked; verified purpose/size/hash/type | Sanitized bytes are written to the bound private chat namespace; no public URL is persisted |
| Attach to message | Sender is a current thread participant and owns verified media bound to that same thread | Media is atomically attached to that thread message; parent swap is denied |
| Read bytes | Authenticated current participant of the same thread containing the media | API proxy returns bytes after authorization on every request |
| List bucket/object | Never exposed to mobile or anonymous callers | Storage service role remains server-side |

## Revocation, links and cache

- The client receives an authenticated API `downloadPath`, not a Supabase public or signed bearer URL.
- A missing or legacy unbound chat upload session is rejected at completion; changing `threadId` under the same idempotency key conflicts rather than reusing a ticket.
- Participant membership is checked for each byte request. Losing thread access therefore blocks the next request immediately.
- Media responses use `Cache-Control: private, no-store, max-age=0`, `Pragma: no-cache`, `Vary: Authorization` and `X-Content-Type-Options: nosniff`.
- There is no link lifetime because no reusable media bearer URL is issued. Access-token/session lifetime remains owned by Day 131/133.
- Bytes already downloaded, copied, screen-captured or cached by software that ignores `no-store` cannot be remotely recalled.

## Legacy public object treatment

- Local/staging inventory and migration rehearsal may copy and verify fixture bytes, replace the database reference, quarantine the old public key and rehearse rollback to private/quarantine.
- This Day does not delete a live object, flip a whole bucket to private or migrate real-user data.
- A discovered live exposure must be reported with target, owner, count and containment proposal before any external mutation.

## Error UX

- `401`: session missing/expired; prompt reauthentication.
- `404`: thread/media is absent or inaccessible. The same response prevents outsider enumeration.
- `410`: reserved for an explicitly deleted attachment; not introduced without lifecycle policy.
- Network/server failure: show the existing attachment placeholder and allow retry. Never fall back to a public URL.
