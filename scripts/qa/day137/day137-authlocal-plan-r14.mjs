export const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
export function buildAuthLocalPlan(f) {
  const states = { register: ['baseline', 'invalid'], resend: ['baseline', 'invalid'], login: ['baseline', 'invalid', 'unverified'], refresh: ['baseline', 'invalid', 'revoked', 'expired'], logout: ['baseline', 'invalid'], oauth: ['baseline', 'invalid'] };
  return Object.entries(states).flatMap(([kind, names]) => roles.flatMap(role => names.map(state => {
    const account = role === 'anonymous' ? 'owner_adopter' : role;
    const url = { register: '/auth/register', resend: '/auth/resend-verification', login: '/auth/login', refresh: '/auth/refresh', logout: '/auth/logout', oauth: '/auth/oauth' }[kind];
    const expectedStatus = state === 'baseline' ? kind === 'register' ? 201 : kind === 'logout' ? 204 : kind === 'oauth' ? 403 : 200 : state === 'unverified' ? 403 : ['register', 'resend', 'oauth'].includes(kind) ? 400 : 401;
    const error = kind === 'oauth' ? state === 'baseline' ? 'AUTH_016' : 'AUTH_012' : state === 'unverified' ? 'AUTH_006' : state === 'revoked' ? 'AUTH_009' : state === 'expired' ? 'AUTH_008' : state === 'invalid' ? { register: 'AUTH_001', resend: 'AUTH_001', login: 'AUTH_003', refresh: 'AUTH_007', logout: 'AUTH_007' }[kind] : undefined;
    return JSON.parse(JSON.stringify({ id: `D137-R14-${kind}-${state}-${role}`, kind, state, role, account, targetUserId: f.users[account], method: 'POST', url, template: url, expectedStatus, error, baseline: state === 'baseline' }));
  })));
}
