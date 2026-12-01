export const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
export function buildChatLocalPlan(f) {
  const states = { thread: ['baseline', 'empty', 'closed', 'missing', 'pagination', 'invalid', 'revoked'], message: ['baseline', 'invalid', 'missing', 'closed', 'replay', 'conflict', 'concurrent', 'revoked', 'media-own', 'media-other', 'media-rollback'], read: ['baseline', 'stale', 'invalid', 'missing', 'closed', 'replay', 'revoked'] };
  return Object.entries(states).flatMap(([kind, names]) => roles.flatMap(role => names.map(state => {
    const id = `D137-R16-${kind}-${state}-${role}`, targetId = state === 'missing' ? f.missingId : f.thread;
    const method = kind === 'thread' ? 'GET' : kind === 'message' ? 'POST' : 'PUT', template = '/adoption/chat/:threadId' + (kind === 'thread' ? '' : kind === 'message' ? '/messages' : '/read');
    const url = template.replace(':threadId', targetId) + (kind === 'thread' ? state === 'pagination' ? '?limit=1' : state === 'invalid' ? '?cursor=not-json' : '' : '');
    let status = kind === 'message' ? 201 : 200, error = null;
    if (role === 'anonymous' || state === 'revoked') { status = 401; error = 'AUTH_013'; }
    else if (state === 'invalid') { status = 400; error = 'ADOPTION_004'; }
    else if (['outsider', 'shelter_B'].includes(role) || state === 'missing') { status = 404; error = 'ADOPTION_007'; }
    else if (kind === 'message' && state === 'closed') { status = 409; error = 'ADOPTION_008'; }
    else if (kind === 'message' && ['media-other', 'media-rollback'].includes(state)) { status = 400; error = 'ADOPTION_004'; }
    const repeat = ['replay', 'conflict', 'concurrent'].includes(state) || kind === 'read' && state === 'stale';
    const expectedStatuses = repeat ? [status, status === 201 && state === 'conflict' ? 409 : status] : [status];
    const expectedErrors = expectedStatuses.map((s, i) => i === 1 && s === 409 && status === 201 ? 'IDEMPOTENCY_001' : error);
    const own = f.pending[role] ?? f.pending.owner_adopter, other = state === 'media-rollback' && ['outsider', 'shelter_B'].includes(role) || role === 'owner_adopter' ? f.pending.shelter_A : f.pending.owner_adopter;
    let payload = kind === 'message' ? { body: '  Synthetic chat message  ', mediaIds: state === 'media-own' ? [own] : state === 'media-other' ? [other] : state === 'media-rollback' ? [own, other] : [] } : kind === 'read' ? { throughMessageId: state === 'stale' ? f.messages[0] : f.messages[2] } : undefined;
    if (state === 'invalid' && payload) payload = { ...payload, senderUserId: f.users.shelter_B };
    return JSON.parse(JSON.stringify({ id, kind, state, role, method, template, url, targetId, expectedStatuses, expectedErrors, baseline: state === 'baseline', payload, idempotencyKey: id, repeat, concurrent: state === 'concurrent' }));
  })));
}
