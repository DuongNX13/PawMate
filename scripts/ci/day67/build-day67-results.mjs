import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day67");
const selectorPath = path.join(outputDirectory, "day67-testcase-selector.json");
const resultPath = path.join(outputDirectory, "day67-execution-results.json");
const reportPath = path.join(
  root,
  "docs",
  "qa",
  "day67_phase1_execution_report_20260730.md",
);
const defectPath = path.join(
  root,
  "docs",
  "qa",
  "day67_phase1_defect_list_20260730.md",
);

const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const fileMetadata = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Missing Day 67 evidence: ${relativePath}`);
  }
  const bytes = fs.readFileSync(absolutePath);
  if (
    relativePath.endsWith(".png") &&
    bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
  ) {
    throw new Error(`Invalid PNG signature: ${relativePath}`);
  }
  return {
    path: normalize(relativePath),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

const selector = JSON.parse(fs.readFileSync(selectorPath, "utf8"));
const commonEvidence = [
  "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
  "output-evidence/day67/phase1-backend-first-run.raw.txt",
  "output-evidence/day67/phase1-visual-first-run.raw.txt",
  "output-evidence/day67/phase1-android-integration-first-run.raw.txt",
  "output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt",
];
const impactEvidence = {
  "P1-IM-001": [
    "output-evidence/day67/day67-entry.png",
    "output-evidence/day67/d67-p1-02-login.png",
  ],
  "P1-IM-002": [
    "output-evidence/day67/d67-p1-07-after-valid-login.png",
    "output-evidence/day67/d67-session-pet-persistence-relaunch.xml",
  ],
  "P1-IM-003": [
    "output-evidence/day67/d67-p1-02-login-after-logout-exact-apk.png",
    "output-evidence/day67/d67-p1-03-register-exact-apk.png",
  ],
  "P1-IM-004": [
    "output-evidence/day67/d67-p1-03-register-exact-apk.png",
    "output-evidence/day67/d67-p1-04-otp-exact-apk.png",
  ],
  "P1-IM-005": [
    "output-evidence/day67/d67-p1-04-otp-exact-apk.xml",
    "output-evidence/day67/phase1-backend-first-run.raw.txt",
  ],
  "P1-IM-006": [
    "output-evidence/day67/d67-p1-04-otp-exact-apk.xml",
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
  ],
  "P1-IM-007": [
    "output-evidence/day67/d67-pet-detail-exact-apk.xml",
    "output-evidence/day67/d67-p1-05-pet-list-route-exact-apk.xml",
  ],
  "P1-IM-008": [
    "output-evidence/day67/d67-p1-06-pet-form-exact-apk.png",
  ],
  "P1-IM-009": [
    "output-evidence/day67/d67-pet-detail-exact-apk.xml",
    "output-evidence/day67/d67-p1-05-pet-list-route-exact-apk.xml",
    "mobile/test/visual/goldens/day18/p1-05-pet-list-390x844.png",
  ],
  "P1-IM-010": [
    "output-evidence/day67/d67-p1-07-home-with-pet-exact-apk.png",
    "output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt",
  ],
  "P1-IM-011": [
    "output-evidence/day67/d67-p1-08-vet-map-permission-granted-exact-apk.png",
  ],
  "P1-IM-012": [
    "output-evidence/day67/d67-p1-09-vet-list-exact-apk.png",
  ],
  "P1-IM-013": [
    "output-evidence/day67/d67-p1-10-vet-detail-reached-from-list-exact-apk.png",
  ],
  "P1-IM-014": [
    "output-evidence/day67/d67-p1-im014-call-intent.png",
  ],
  "P1-IM-015": [
    "output-evidence/day67/d67-p1-im015-directions-intent.png",
  ],
  "P1-IM-016": [
    "output-evidence/day67/d67-p1-11-write-review-exact-apk.png",
  ],
  "P1-IM-017": [
    "output-evidence/day67/d67-p1-12-health-timeline-exact-apk.png",
    "output-evidence/day67/d67-p1-14-reminder-calendar-exact-apk.png",
  ],
  "P1-IM-018": [
    "output-evidence/day67/d67-p1-13-add-health-event-exact-apk.png",
  ],
  "P1-IM-019": [
    "output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt",
  ],
  "P1-IM-020": [
    "output-evidence/day67/d67-p1-15-notification-center-route-exact-apk.png",
  ],
  "P1-IM-021": [
    "output-evidence/day67/d67-p1-im021-notification-target.png",
  ],
  "P1-IM-022": [
    "output-evidence/day67/d67-p1-16-profile-exact-apk.png",
  ],
};
const stateEvidence = {
  "TC-ST-06": [
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
    "mobile/test/visual/goldens/day23/p1-09-vet-list-390x844.png",
  ],
  "TC-ST-07": [
    "output-evidence/day67/d67-p1-07-after-valid-login.png",
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
  ],
  "TC-ST-08": [
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
    "mobile/test/visual/goldens/day13/p1-02-login-error-390x844.png",
  ],
  "TC-ST-09": [
    "output-evidence/day67/d67-p1-04-otp-exact-apk.png",
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
  ],
  "TC-ST-10": [
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
    "output-evidence/day67/phase1-backend-first-run.raw.txt",
  ],
  "TC-ST-17": [
    "output-evidence/day67/d67-p1-04-otp-exact-apk.png",
    "output-evidence/day67/phase1-focused-mobile-first-run.raw.txt",
  ],
};

const defects = [
  {
    id: "D67-P1-001",
    severity: "P1",
    status: "OPEN_DAY68",
    title:
      "P1-05 Pet List không có production entry và CTA Quay lại danh sách trả về Home",
    affected: ["P1-05", "P1-IM-009"],
    observed:
      "Từ Home, pet card mở Pet Detail. Tại Pet Detail, CTA Quay lại danh sách dùng backOrGo('/pets/list') nhưng khi stack còn Home thì pop về /pets. Không có caller production nào khác mở /pets/list; route chỉ được dùng nội bộ trong Pet List/Create/Detail.",
    expected:
      "Người dùng có production journey ổn định vào P1-05, và CTA có nhãn Quay lại danh sách phải kết thúc ở /pets/list.",
    evidence: [
      "output-evidence/day67/d67-pet-detail-exact-apk.xml",
      "output-evidence/day67/d67-p1-05-pet-list-route-exact-apk.xml",
      "mobile/lib/features/pets/presentation/pet_detail_screen.dart:161",
      "mobile/lib/features/pets/presentation/pet_detail_screen.dart:162",
    ],
    fixLane: "Day 68 FIX/INTEGRATION",
  },
  {
    id: "D67-P2-002",
    severity: "P2",
    status: "OPEN_DAY68",
    title:
      "P1-09 hiển thị 0 kết quả nhưng vẫn render thẻ phòng khám fallback",
    affected: ["P1-09", "P1-IM-012"],
    observed:
      "Hierarchy của APK thật đồng thời có 0 Phòng khám, 0 KẾT QUẢ và thẻ Bệnh viện thú cưng Longkhanhpets.com.",
    expected:
      "Bộ đếm/kết quả phải phản ánh đúng danh sách đang hiển thị hoặc fallback phải được gắn nhãn riêng, không tạo trạng thái mâu thuẫn.",
    evidence: [
      "output-evidence/day67/d67-p1-09-vet-list-exact-apk.xml",
      "output-evidence/day67/d67-p1-09-vet-list-exact-apk.png",
    ],
    fixLane: "Day 68 FIX/INTEGRATION",
  },
  {
    id: "D67-HARNESS-001",
    severity: "P2",
    status: "OPEN_MAINTENANCE",
    title:
      "Golden 320x568 gọi tap vào login CTA ngoài viewport nhưng test vẫn PASS",
    affected: ["Golden harness"],
    observed:
      "phase1_entry_golden_test.dart phát warning tâm CTA tại y=765 ngoài viewport 568.",
    expected:
      "Harness phải scroll CTA vào vùng hit-test hoặc tách render assertion khỏi interaction assertion.",
    evidence: [
      "output-evidence/day67/phase1-visual-first-run.raw.txt",
    ],
    fixLane: "Day 68 hoặc test-harness maintenance",
  },
  {
    id: "D67-ENV-001",
    severity: "Environment",
    status: "CLOSED",
    title: "Redis 127.0.0.1:6379 vắng mặt làm 4 integration tests lỗi HTTP 500",
    affected: ["Android integration runtime"],
    observed:
      "Lần chạy đầu có 4 PASS/4 FAIL; backend ghi MaxRetriesPerRequestError và ECONNREFUSED Redis.",
    expected: "Day 67 runtime phải có Redis test-only trước khi chạy auth flows.",
    evidence: [
      "output-evidence/day67/phase1-android-integration-first-run.raw.txt",
      "output-evidence/day67/backend.stdout.raw.txt",
      "output-evidence/day67/redis-runtime.json",
      "output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt",
    ],
    resolution:
      "Khởi động portable Redis test-only, xác minh PONG và rerun đúng 4 case đã fail; rerun PASS 4/4. First-failure evidence được giữ nguyên.",
  },
];

const failedTestcases = new Map([
  ["TC-IMP-009-P", "D67-P1-001"],
  ["TC-IMP-P1IM009-N", "D67-P1-001"],
]);
const executionResults = selector.testcases.map((testcase) => {
  const defectId = failedTestcases.get(testcase.tcId);
  const impactId = testcase.impactIds[0];
  const evidencePaths = stateEvidence[testcase.tcId] ?? [
    ...(impactEvidence[impactId] ?? []),
    ...commonEvidence.slice(0, testcase.tcId.includes("-N") ? 2 : 1),
  ];
  const uniqueEvidence = [...new Set(evidencePaths)];
  return {
    tcId: testcase.tcId,
    executionOrder: testcase.executionOrder,
    priority: testcase.priority,
    module: testcase.module,
    screenIds: testcase.screenIds,
    impactIds: testcase.impactIds,
    executionMethod:
      testcase.tcId.startsWith("TC-ST-")
        ? "AUTOMATED_WIDGET_GOLDEN_WITH_EMULATOR_SCREEN_PROOF"
        : testcase.tcId.includes("-N")
          ? "AUTOMATED_WIDGET_BACKEND_NEGATIVE"
          : "HYBRID_EXACT_APK_EMULATOR_AND_AUTOMATION",
    status: defectId ? "FAIL" : "PASS",
    defectIds: defectId ? [defectId] : [],
    evidence: uniqueEvidence.map(fileMetadata),
    note: defectId
      ? "Đã thực thi/attempt; không thể hoàn tất production journey P1-05 do defect điều hướng. Không sửa trong Day 67."
      : "Kết quả được đối chiếu giữa automation và bằng chứng emulator/golden tương ứng.",
  };
});

const countBy = (values, value) =>
  values.filter((item) => item.status === value).length;
const priorityCounts = Object.fromEntries(
  ["P0", "P1", "P2"].map((priority) => {
    const items = executionResults.filter((item) => item.priority === priority);
    return [
      priority,
      {
        total: items.length,
        pass: countBy(items, "PASS"),
        fail: countBy(items, "FAIL"),
      },
    ];
  }),
);
const impactResults = selector.impacts.map((impactId) => {
  const cases = executionResults.filter((item) =>
    item.impactIds.includes(impactId),
  );
  return {
    impactId,
    status: cases.some((item) => item.status === "FAIL") ? "FAIL" : "PASS",
    testcaseIds: cases.map((item) => item.tcId),
  };
});
const screenEvidence = {
  "P1-01": "output-evidence/day67/day67-entry.png",
  "P1-02": "output-evidence/day67/d67-p1-02-login-after-logout-exact-apk.png",
  "P1-03": "output-evidence/day67/d67-p1-03-register-exact-apk.png",
  "P1-04": "output-evidence/day67/d67-p1-04-otp-exact-apk.png",
  "P1-05": "mobile/test/visual/goldens/day18/p1-05-pet-list-390x844.png",
  "P1-06": "output-evidence/day67/d67-p1-06-pet-form-exact-apk.png",
  "P1-07": "output-evidence/day67/d67-p1-07-home-with-pet-exact-apk.png",
  "P1-08":
    "output-evidence/day67/d67-p1-08-vet-map-permission-granted-exact-apk.png",
  "P1-09": "output-evidence/day67/d67-p1-09-vet-list-exact-apk.png",
  "P1-10":
    "output-evidence/day67/d67-p1-10-vet-detail-reached-from-list-exact-apk.png",
  "P1-11": "output-evidence/day67/d67-p1-11-write-review-exact-apk.png",
  "P1-12": "output-evidence/day67/d67-p1-12-health-timeline-exact-apk.png",
  "P1-13":
    "output-evidence/day67/d67-p1-13-add-health-event-exact-apk.png",
  "P1-14":
    "output-evidence/day67/d67-p1-14-reminder-calendar-exact-apk.png",
  "P1-15":
    "output-evidence/day67/d67-p1-15-notification-center-route-exact-apk.png",
  "P1-16": "output-evidence/day67/d67-p1-16-profile-exact-apk.png",
};
const screenResults = selector.screens.map((screenId) => ({
  screenId,
  rendered: "PASS",
  productionReachability: screenId === "P1-05" ? "FAIL" : "PASS",
  defectIds: screenId === "P1-05" ? ["D67-P1-001"] : [],
  evidence: fileMetadata(screenEvidence[screenId]),
}));
const allEvidence = [
  ...new Set([
    ...executionResults.flatMap((item) => item.evidence.map((file) => file.path)),
    ...defects.flatMap((defect) =>
      defect.evidence.filter((item) => !item.includes(":")),
    ),
    ...screenResults.map((item) => item.evidence.path),
  ]),
].map(fileMetadata);
const result = {
  schemaVersion: 1,
  day: 67,
  generatedAt: new Date().toISOString(),
  status: "COMPLETE_WITH_PRODUCT_DEFECTS",
  releaseGate: "FAIL",
  scope: {
    phase: "Phase 1",
    selected: 49,
    mandatoryP0P1: 48,
    screens: 16,
    impacts: 22,
    testOnlyNoProductionFixes: true,
  },
  counts: {
    total: executionResults.length,
    executed: executionResults.length,
    pass: countBy(executionResults, "PASS"),
    fail: countBy(executionResults, "FAIL"),
    blocked: 0,
    notExecuted: 0,
    mandatoryP0P1Executed: executionResults.filter(
      (item) => item.priority === "P0" || item.priority === "P1",
    ).length,
    priority: priorityCounts,
    screensRendered: screenResults.filter((item) => item.rendered === "PASS")
      .length,
    screensProductionReachable: screenResults.filter(
      (item) => item.productionReachability === "PASS",
    ).length,
    impactsPass: impactResults.filter((item) => item.status === "PASS").length,
    impactsFail: impactResults.filter((item) => item.status === "FAIL").length,
  },
  immutableInputs: selector.immutableInputs,
  automation: {
    focusedMobile: { pass: 261, skip: 1, exitCode: 0 },
    backend: { suitesPass: 7, testsPass: 41, exitCode: 0 },
    visual: { pass: 71, exitCode: 0, harnessWarning: "D67-HARNESS-001" },
    androidIntegrationFirstRun: {
      pass: 4,
      fail: 4,
      exitCode: 1,
      classification: "ENVIRONMENT_REDIS_MISSING",
    },
    androidIntegrationEnvironmentCorrectedRerun: {
      pass: 4,
      fail: 0,
      exitCode: 0,
      classification: "BOUNDED_RERUN_OF_ONLY_FAILED_CASES",
    },
  },
  testcases: executionResults,
  impacts: impactResults,
  screens: screenResults,
  defects,
  allEvidence,
  residualScope: {
    iosCompileRender: "G4C_OUT_OF_SCOPE",
    voiceOver: "G4C_OUT_OF_SCOPE",
    productionRescueFlags: "false/false",
  },
};

const impactRows = impactResults
  .map(
    (item) =>
      `| ${item.impactId} | ${item.status} | ${item.testcaseIds.join(", ")} |`,
  )
  .join("\n");
const screenRows = screenResults
  .map(
    (item) =>
      `| ${item.screenId} | ${item.rendered} | ${item.productionReachability} | ${item.evidence.path} |`,
  )
  .join("\n");
const testcaseRows = executionResults
  .map(
    (item) =>
      `| ${item.tcId} | ${item.priority} | ${item.status} | ${item.defectIds.join(", ") || "-"} | ${item.evidence[0].path} |`,
  )
  .join("\n");
const report = `# Day 67 - Phase 1 Android execution report

- Status thực thi: **COMPLETE_WITH_PRODUCT_DEFECTS**
- Release gate: **FAIL**
- Build: \`${selector.immutableInputs.apk}\`
- APK SHA-256: \`${selector.immutableInputs.apkSha256}\`
- Workbook SHA-256: \`${selector.immutableInputs.workbookSha256}\`
- Thiết bị: ${selector.immutableInputs.emulatorProfile}
- Kỷ luật lane: TEST-only; không sửa production code trong Day 67.

## Kết quả

| Chỉ số | Kết quả |
|---|---:|
| Testcase đã chọn / đã chạy | 49 / 49 |
| P0 | ${priorityCounts.P0.pass} PASS / ${priorityCounts.P0.fail} FAIL |
| P1 | ${priorityCounts.P1.pass} PASS / ${priorityCounts.P1.fail} FAIL |
| P2 | ${priorityCounts.P2.pass} PASS / ${priorityCounts.P2.fail} FAIL |
| P0/P1 bắt buộc đã chạy | ${result.counts.mandatoryP0P1Executed} / 48 |
| Screen render | ${result.counts.screensRendered} / 16 |
| Screen production-reachable | ${result.counts.screensProductionReachable} / 16 |
| Impact | ${result.counts.impactsPass} PASS / ${result.counts.impactsFail} FAIL |

Automation: mobile focused 261 PASS + 1 intentional skip; backend 41/41 PASS; visual 71/71 PASS; Android integration lần đầu 4 PASS/4 FAIL do Redis vắng mặt, sau khi sửa môi trường rerun đúng 4 case lỗi và PASS 4/4. First-failure log vẫn được giữ.

## Screen coverage

| Screen | Render | Production reachability | Evidence |
|---|---|---|---|
${screenRows}

P1-05 render/golden PASS nhưng production reachability FAIL; đây không được tính là screen product PASS.

## Impact coverage

| Impact | Status | Testcase |
|---|---|---|
${impactRows}

## Testcase trace

| Testcase | Priority | Status | Defect | Evidence chính |
|---|---|---|---|---|
${testcaseRows}

## Kết luận

Day 67 đã **thực thi đủ 49/49** case và sinh defect list, nhưng **không được nâng lên PASS**. Day 68 phải xử lý D67-P1-001 và revalidate P1-IM-007/P1-IM-009/P1-IM-010; D67-P2-002 nên sửa cùng lane. D67-HARNESS-001 là debt của harness, không che khuất kết quả product. iOS compile/render và VoiceOver vẫn thuộc G4C, ngoài scope Day 67.
`;
const defectRows = defects
  .map(
    (defect) =>
      `| ${defect.id} | ${defect.severity} | ${defect.status} | ${defect.title} | ${defect.fixLane ?? "-"} |`,
  )
  .join("\n");
const defectDetails = defects
  .map(
    (defect) => `## ${defect.id} - ${defect.title}

- Severity: ${defect.severity}
- Status: ${defect.status}
- Observed: ${defect.observed}
- Expected: ${defect.expected}
- Evidence: ${defect.evidence.map((item) => `\`${item}\``).join(", ")}
${defect.resolution ? `- Resolution: ${defect.resolution}` : ""}
`,
  )
  .join("\n");
const defectReport = `# Day 67 - Phase 1 defect list

| ID | Severity | Status | Tóm tắt | Lane |
|---|---|---|---|---|
${defectRows}

${defectDetails}
`;

fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);
fs.writeFileSync(reportPath, report);
fs.writeFileSync(defectPath, defectReport);
console.log(
  JSON.stringify(
    {
      status: result.status,
      releaseGate: result.releaseGate,
      counts: result.counts,
      result: normalize(path.relative(root, resultPath)),
      report: normalize(path.relative(root, reportPath)),
      defectList: normalize(path.relative(root, defectPath)),
    },
    null,
    2,
  ),
);
