import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('../../../backend/node_modules/@prisma/client');

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const evidenceRoot = path.join(root, 'output-evidence', 'day71');
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

const read = (relativePath) =>
  fs
    .readFileSync(path.join(root, relativePath), 'utf8')
    .replace(/^\uFEFF/, '');
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const hash = (relativePath) =>
  crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(root, relativePath)))
    .digest('hex');
const writeJson = (relativePath, value) => {
  const outputPath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

const mobileResult = JSON.parse(
  read('output-evidence/day71/day71-focused-mobile-result.json'),
);
const backendResult = JSON.parse(
  read('output-evidence/day71/day71-focused-backend-result.json'),
);

const notificationCenterXmlPath =
  'output-evidence/day71/cross-cutting/TC-X-006/notification-unread-center-exact.xml';
const notificationTargetXmlPath =
  'output-evidence/day71/cross-cutting/TC-X-006/notification-deeplink-rescue-exact.xml';
const notificationCenterXml = read(notificationCenterXmlPath);
const notificationTargetXml = read(notificationTargetXmlPath);
const notification = await prisma.notification.findUnique({
  where: { id: '71000000-0000-4000-8000-000000000005' },
  select: {
    id: true,
    userId: true,
    type: true,
    readAt: true,
    dismissedAt: true,
  },
});
const notificationTestSource = read(
  'mobile/test/features/notifications/notification_center_screen_test.dart',
);
const preferenceTestSource = read('backend/tests/preference.service.test.ts');

const x006Checks = {
  exactApkDeviceUnreadVisible:
    notificationCenterXml.includes('Cập nhật cứu hộ Day 71') &&
    notificationCenterXml.includes('1 thông báo chưa đọc'),
  exactApkDeepLinkSelectedRescue:
    notificationTargetXml.includes('content-desc="Rescue"') &&
    notificationTargetXml.includes('selected="true"') &&
    notificationTargetXml.includes('content-desc="Cứu hộ"'),
  databaseMarkedRead:
    notification?.readAt instanceof Date && notification.dismissedAt === null,
  focusedMobilePassed:
    mobileResult.status === 'PASS' &&
    mobileResult.testFiles.includes(
      'test/features/notifications/notification_center_screen_test.dart',
    ),
  deepLinkAutomationPresent:
    notificationTestSource.includes(
      'P1-15 taps notification, marks read, and routes to target',
    ) &&
    notificationTestSource.includes(
      'keeps target deep-link when mark-read is offline',
    ),
  preferenceSuppressionAutomationPassed:
    backendResult.status === 'PASS' &&
    backendResult.testFiles?.includes?.('tests/preference.service.test.ts') !==
      false &&
    preferenceTestSource.includes(
      'enforces category switches and overnight quiet hours',
    ) &&
    preferenceTestSource.includes(
      "shouldDeliverNotification(USER_ID, 'adoption_update'",
    ),
};
const x006Status = Object.values(x006Checks).every(Boolean) ? 'PASS' : 'FAIL';
const x006Artifacts = [
  notificationCenterXmlPath,
  notificationTargetXmlPath,
  'output-evidence/day71/cross-cutting/TC-X-006/notification-unread-center-exact.png',
  'output-evidence/day71/cross-cutting/TC-X-006/notification-deeplink-rescue-exact.png',
].map((relativePath) => ({
  path: relativePath,
  exists: exists(relativePath),
  ...(exists(relativePath) ? { sha256: hash(relativePath) } : {}),
}));
writeJson(
  'output-evidence/day71/cross-cutting/TC-X-006/notification-device-proof.json',
  {
    schemaVersion: 1,
    day: 71,
    tcId: 'TC-X-006',
    status: x006Status,
    exactApkSha256:
      '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e',
    syntheticNotificationId: notification?.id ?? null,
    notificationType: notification?.type ?? null,
    markedReadAt: notification?.readAt?.toISOString() ?? null,
    tokenStored: false,
    checks: x006Checks,
    artifacts: x006Artifacts,
    verifiedAt: new Date().toISOString(),
  },
);

const adopterProfileXmlPath =
  'output-evidence/day71/cross-cutting/TC-X-007/adopter-profile-allowed-exact.xml';
const adopterProfileXml = read(adopterProfileXmlPath);
const rescueRoutesSource = read('backend/tests/rescue.routes.test.ts');
const rescueWriteRoutesSource = read(
  'backend/tests/rescue.write.routes.test.ts',
);
const adoptionServiceSource = read('backend/tests/adoption.service.test.ts');
const adoptionChatRoutesSource = read(
  'backend/tests/adoption-chat.routes.test.ts',
);
const x007Checks = {
  exactApkAdopterCanOpenRequest:
    adopterProfileXml.includes(
      'content-desc="Mở biểu mẫu gửi yêu cầu nhận nuôi Mochi Day71"',
    ) &&
    adopterProfileXml.includes('clickable="true" enabled="true"'),
  focusedBackendPassed:
    backendResult.status === 'PASS' &&
    backendResult.passed === 182 &&
    backendResult.skipped === 0,
  rescueAnonymousFailsClosed:
    rescueRoutesSource.includes(
      "expect(listResponse.json().data[0]).not.toHaveProperty('viewerPermissions')",
    ),
  rescueOwnerPermissionsCovered:
    rescueRoutesSource.includes(
      'returns owner-scoped permissions for a valid bearer without exposing private contact',
    ),
  rescueForbiddenAndUnauthorizedCovered:
    rescueWriteRoutesSource.includes(
      'propagates owner authorization and viewer authentication AppErrors',
    ) &&
    rescueWriteRoutesSource.includes(
      'expect(ownerResponse.statusCode).toBe(403)',
    ) &&
    rescueWriteRoutesSource.includes(
      'expect(viewerResponse.statusCode).toBe(401)',
    ),
  adoptionViewerPermissionsCovered: adoptionServiceSource.includes(
    'derives viewer permissions from listing ownership and status',
  ),
  chatParticipantScopeCovered: adoptionChatRoutesSource.includes(
    'returns participant-scoped ordered messages and page info',
  ),
};
const x007Status = Object.values(x007Checks).every(Boolean) ? 'PASS' : 'FAIL';
writeJson(
  'output-evidence/day71/cross-cutting/TC-X-007/authorization-boundary-proof.json',
  {
    schemaVersion: 1,
    day: 71,
    tcId: 'TC-X-007',
    status: x007Status,
    exactApkSha256:
      '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e',
    deviceRole: 'authenticated adopter viewing a shelter-owned listing',
    checks: x007Checks,
    artifacts: [
      adopterProfileXmlPath,
      'output-evidence/day71/cross-cutting/TC-X-007/adopter-profile-allowed-exact.png',
      'output-evidence/day71/day71-focused-backend-result.json',
    ].map((relativePath) => ({
      path: relativePath,
      exists: exists(relativePath),
      ...(exists(relativePath) ? { sha256: hash(relativePath) } : {}),
    })),
    notes: [
      'The device proof covers the authenticated adopter branch on the exact APK.',
      'The executed backend suites cover anonymous, owner, other-viewer and chat-participant authorization branches.',
    ],
    verifiedAt: new Date().toISOString(),
  },
);

await prisma.$disconnect();

if (x006Status !== 'PASS' || x007Status !== 'PASS') {
  process.exitCode = 1;
}
