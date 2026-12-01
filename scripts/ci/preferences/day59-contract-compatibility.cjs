const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../../..');
const contractPath = path.join(
  root,
  'docs',
  'architecture',
  'pawmate_api_contract_v1.json',
);
const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
const endpoints = new Map(
  contract.endpoints.map((endpoint) => [endpoint.id, endpoint]),
);
const expected = {
  'preferences.notifications.get': ['GET', '/me/notification-preferences'],
  'preferences.notifications.update': [
    'PUT',
    '/me/notification-preferences',
  ],
  'preferences.privacy.get': ['GET', '/me/privacy-defaults'],
  'preferences.privacy.update': ['PUT', '/me/privacy-defaults'],
};
const failures = [];
for (const [id, [method, route]] of Object.entries(expected)) {
  const endpoint = endpoints.get(id);
  if (!endpoint) {
    failures.push(`${id}: missing`);
    continue;
  }
  if (
    endpoint.method !== method ||
    endpoint.path !== route ||
    endpoint.auth !== 'owner' ||
    endpoint.successStatus !== 200 ||
    endpoint.implementation !== 'implemented-day59'
  ) {
    failures.push(`${id}: method/path/auth/status/implementation drift`);
  }
}
const dtoChecks = [
  ['UpdateNotificationPreferencesRequest', [
    'expectedVersion',
    'nearbyLostCases',
    'chatMessages',
    'adoptionUpdates',
    'quietHoursEnabled',
  ]],
  ['UpdatePrivacyDefaultsRequest', [
    'expectedVersion',
    'hideHouseNumber',
    'hidePhoneByDefault',
    'reviewMediaBeforePublish',
  ]],
];
for (const [name, required] of dtoChecks) {
  const dto = contract.dtos[name];
  for (const field of required) {
    if (!dto?.required?.includes(field)) failures.push(`${name}: ${field}`);
  }
}
const result = {
  status: failures.length === 0 ? 'PASS' : 'FAIL',
  contract: 'pawmate_api_contract_v1',
  endpoints: Object.keys(expected).length,
  failures,
};
console.log(JSON.stringify(result, null, 2));
if (failures.length > 0) process.exitCode = 1;
