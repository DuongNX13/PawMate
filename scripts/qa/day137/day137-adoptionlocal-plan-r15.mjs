export const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
export function buildAdoptionLocalPlan(f) {
  const states = { requests: ['baseline', 'empty', 'revoked'], list: ['baseline', 'empty', 'filtered', 'invalid', 'pagination', 'revoked'], detail: ['baseline', 'unavailable', 'deleted', 'revoked'], decision: ['baseline', 'invalid', 'missing', 'unavailable', 'replay', 'conflict', 'concurrent', 'revoked'], request: ['baseline', 'invalid', 'missing', 'unavailable', 'duplicate', 'replay', 'conflict', 'concurrent', 'revoked'] };
  return Object.entries(states).flatMap(([kind, names]) => roles.flatMap(role => names.map(state => {
    const write = ['decision', 'request'].includes(kind), method = write ? 'POST' : 'GET';
    const id = `D137-R15-${kind}-${state}-${role}`, targetId = state === 'missing' ? f.missingId : state === 'deleted' ? f.listings.e : state === 'unavailable' ? f.listings.c : f.listings.a;
    const template = kind === 'requests' ? '/adoption/requests' : kind === 'list' ? '/adoption/listings' : '/adoption/listings/:listingId' + (write ? kind === 'decision' ? '/decisions' : '/requests' : '');
    const url = template.replace(':listingId', targetId) + (kind === 'list' ? state === 'filtered' ? '?species=other' : state === 'invalid' ? '?species=dragon' : state === 'pagination' ? '?limit=1' : '' : '');
    let status = write ? 201 : 200, error;
    if (role === 'anonymous') { status = 401; error = 'AUTH_013'; }
    else if (state === 'revoked') { status = 401; error = 'AUTH_009'; }
    else if (state === 'invalid') { status = 400; error = 'ADOPTION_004'; }
    else if (['missing', 'deleted'].includes(state)) { status = 404; error = 'ADOPTION_003'; }
    else if (write && role === 'shelter_A') { status = 403; error = 'ADOPTION_005'; }
    else if (write && state === 'unavailable') { status = 409; error = 'ADOPTION_004'; }
    const repeat = ['replay', 'conflict', 'concurrent', 'duplicate'].includes(state);
    const expectedStatuses = repeat ? [status, status === 201 && ['conflict', 'duplicate'].includes(state) ? 409 : status] : [status];
    const expectedErrors = expectedStatuses.map((s, i) => i === 1 && status === 201 && s === 409 ? state === 'duplicate' ? 'ADOPTION_006' : 'IDEMPOTENCY_001' : error ?? null);
    let payload = kind === 'decision' ? { decision: 'like' } : kind === 'request' ? { livingCondition: 'Owned safe home', petExperience: 'Two years', carePlan: 'Daily care', commitmentAccepted: true, note: 'Synthetic fixture' } : undefined;
    if (state === 'invalid' && write) payload = { ...payload, shelterId: f.users.shelter_B };
    return JSON.parse(JSON.stringify({ id, kind, state, role, method, template, url, targetId, expectedStatuses, expectedErrors, baseline: state === 'baseline', payload, idempotencyKey: id, repeat, concurrent: state === 'concurrent' }));
  })));
}
