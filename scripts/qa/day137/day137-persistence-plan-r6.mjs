// Frozen requirement recipes. No result/response is an input to expectations.
export const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
export function buildPersistencePlan(f) {
  const plan = [];
  const definitions = [
    ['PET-GET', 'GET', `/pets/${f.pet}`, 'pet', undefined],
    ['PET-UPDATE', 'PUT', `/pets/${f.pet}`, 'pet', { name: 'Updated pet' }],
    ['PET-DELETE', 'DELETE', `/pets/${f.pet}`, 'pet', undefined],
    ['HEALTH-LIST', 'GET', `/pets/${f.pet}/health-records`, 'health', undefined],
    ['HEALTH-CREATE', 'POST', `/pets/${f.pet}/health-records`, 'health', { type: 'checkup', date: '2026-09-30', title: 'Created checkup', createdByUserId: f.users.outsider, petId: f.otherPet }],
    ['HEALTH-UPDATE', 'PUT', `/pets/${f.pet}/health-records/${f.health}`, 'health', { title: 'Updated checkup', createdByUserId: f.users.outsider, petId: f.otherPet }],
    ['HEALTH-DELETE', 'DELETE', `/pets/${f.pet}/health-records/${f.health}`, 'health', undefined],
    ['REMINDER-LIST', 'GET', `/pets/${f.pet}/reminders`, 'reminder', undefined],
    ['REMINDER-CREATE', 'POST', `/pets/${f.pet}/reminders`, 'reminder', { title: 'Created reminder', reminderAt: f.reminderAt, createdByUserId: f.users.outsider, petId: f.otherPet }],
    ['REMINDER-UPDATE', 'PATCH', `/pets/${f.pet}/reminders/${f.reminder}`, 'reminder', { title: 'Updated reminder', createdByUserId: f.users.outsider, petId: f.otherPet }],
    ['REMINDER-DELETE', 'DELETE', `/pets/${f.pet}/reminders/${f.reminder}`, 'reminder', undefined],
    ['REMINDER-SNOOZE', 'POST', `/pets/${f.pet}/reminders/${f.reminder}/snooze`, 'reminder', { snoozedUntil: f.snoozeAt }],
    ['REMINDER-DONE', 'POST', `/pets/${f.pet}/reminders/${f.reminder}/mark-done`, 'reminder', undefined],
  ];
  function add(def, role, state, parent = 'active', resource = 'active', invalid = false, suffix = '') {
    const [operation, method, baseUrl, table, basePayload] = def;
    let url = baseUrl;
    if (parent === 'missing') url = url.replace(f.pet, f.missingPet);
    if (resource === 'missing') url = url.replace(table === 'health' ? f.health : f.reminder, f.missingChild);
    let payload = basePayload;
    if (invalid) {
      payload = operation.startsWith('PET') ? { name: '' } : operation === 'REMINDER-SNOOZE' ? { snoozedUntil: 'not-a-date' }
        : operation.startsWith('HEALTH') ? { ...basePayload, type: 'invalid-type' } : { ...basePayload, title: '' };
    }
    let status = 200, error;
    if (role === 'anonymous') { status = 401; error = 'PET_001'; }
    else if (parent !== 'active') { status = 404; error = 'PET_005'; }
    else if (role !== 'owner_adopter') { status = 403; error = 'PET_006'; }
    else if (resource !== 'active') { status = 404; error = table === 'health' ? 'HEALTH_004' : 'REMINDER_004'; }
    else if (invalid) { status = 400; error = table === 'pet' ? 'PET_011' : table === 'health' ? 'HEALTH_002' : 'REMINDER_002'; }
    else if (operation.endsWith('CREATE')) status = 201;
    else if (method === 'DELETE') status = 204;
    plan.push({ id: `D137-R6-${operation}-${state}-${role}${suffix}`, operation, role, state, parent, resource, invalid,
      method, url, table, payload, expectedStatus: status, ...(error ? { error } : {}),
      basis: 'D137-V01/V02; pets.ts verified caller and Pet/Health/Reminder ownership, validation, list and transition contracts' });
  }
  for (const role of roles) for (const def of definitions) {
    add(def, role, 'active');
    for (const parent of ['missing', 'deleted']) add(def, role, `parent_${parent}`, parent);
    if (def[0].includes('UPDATE') || def[0].endsWith('CREATE') || def[0] === 'REMINDER-SNOOZE') add(def, role, 'invalid_owned_payload', 'active', 'active', true);
    if (def[2].includes(f.health) || def[2].includes(f.reminder)) {
      for (const resource of ['missing', 'deleted', 'wrong_parent']) add(def, role, `child_${resource}`, 'active', resource);
    }
    if (def[0] === 'REMINDER-LIST') {
      for (const state of ['scheduled', 'snoozed', 'done']) add(def, role, state);
      add([def[0], def[1], `${def[2]}?includeDone=true`, def[3], def[4]], role, 'done', 'active', 'active', false, '-includeDone');
    }
  }
  return plan;
}

export function expectedRowFields(c, f) {
  const common = c.table === 'pet' ? { user_id: f.users.owner_adopter } : { pet_id: f.pet, created_by_user_id: f.users.owner_adopter };
  if (c.table === 'pet') return { ...common, name: c.operation === 'PET-UPDATE' ? 'Updated pet' : 'Seed pet' };
  if (c.table === 'health') return { ...common, title: c.operation === 'HEALTH-CREATE' ? 'Created checkup' : c.operation === 'HEALTH-UPDATE' ? 'Updated checkup' : 'Seed checkup', record_type: 'checkup', record_date: '2026-09-30' };
  const state = c.state === 'done' || c.operation === 'REMINDER-DONE' ? 'done' : 'scheduled';
  return { ...common, title: c.operation === 'REMINDER-CREATE' ? 'Created reminder' : c.operation === 'REMINDER-UPDATE' ? 'Updated reminder' : 'Seed reminder', status: state, repeat_rule: 'none', timezone: 'Asia/Bangkok',
    ...(c.operation === 'REMINDER-SNOOZE' || c.state === 'snoozed' ? { snoozed_until: f.snoozeAt, next_trigger_at: f.snoozeAt } : c.operation === 'REMINDER-DONE' || c.state === 'done' ? { next_trigger_at: null } : { next_trigger_at: f.reminderAt }) };
}
