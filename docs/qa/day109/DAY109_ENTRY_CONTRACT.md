# Day 109 — Entry contract

## Dependency

Day 108 is PASS with open P0/P1 = 0. Day 109 is the only active execution
day; Day 110 remains NOT_STARTED until this day closes PASS.

## Scope

- Revalidate P2-09 Adoption Deck, P2-10 Adoption Profile and P2-11 Request.
- Complete DT-03 My Adoption Requests with server-authoritative request status.
- Preserve duplicate-active-request prevention on the server and client.
- Carry listing availability with each request so closed/adopted/deleted items
  never expose a stale profile CTA.
- On submit success expose exactly the two required destinations: private chat
  and My Adoption Requests.
- Prove submitted/reviewing/approved/rejected/cancelled, deleted listing,
  unavailable listing, long labels, empty and error states.

## Allowed production paths

- `mobile/lib/features/adoption/**`
- `backend/src/features/adoption/**`
- `backend/src/services/adoption/**`

No schema change is required. Backend/API additions are backward-compatible.
No production or cloud writes are authorized.

## Exit criteria

- Request status and listing availability originate from server response.
- Concurrent/duplicate active request is blocked.
- Deleted/unavailable request cards do not route to a stale listing.
- Submit success routes to Chat or My Requests.
- Focused and Adoption-wide mobile/backend tests, goldens, analyze/build/lint,
  and scoped diff checks pass with open P0/P1 = 0.
