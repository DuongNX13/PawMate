import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../..");
const outputDir = path.join(root, "output-evidence", "day65");
const testDataDir = path.join(root, "docs", "qa", "test-data");
const traceabilityPath = path.join(
  root,
  "docs",
  "qa",
  "pawmate_traceability_matrix_v1.csv",
);
const screenPath = path.join(
  root,
  "docs",
  "qa",
  "pawmate_screen_state_traceability_v1.csv",
);
const contractPath = path.join(
  root,
  "docs",
  "architecture",
  "pawmate_state_navigation_permission_v1.json",
);

const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(value);
      value = "";
    } else if (character === "\n") {
      row.push(value.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
  }
  if (value.length > 0 || row.length > 0) {
    row.push(value.replace(/\r$/, ""));
    rows.push(row);
  }
  const headers = rows.shift();
  return rows
    .filter((item) => item.some((cell) => cell !== ""))
    .map((item) =>
      Object.fromEntries(headers.map((header, index) => [header, item[index] ?? ""])),
    );
};

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const traceability = parseCsv(fs.readFileSync(traceabilityPath, "utf8")).map(
  (row) => {
    const impactId =
      row["Planned test ID(s)"].match(/P[12]-IM-\d{3}/)?.[0] ?? "";
    if (!impactId) throw new Error(`Impact ID missing at source row ${row["Source row"]}`);
    return { ...row, impactId };
  },
);
const screens = parseCsv(fs.readFileSync(screenPath, "utf8"));
const contract = JSON.parse(fs.readFileSync(contractPath, "utf8"));
const states = contract.stateCoverageCatalog;

if (traceability.length !== 50) {
  throw new Error(`Expected 50 impacts, received ${traceability.length}`);
}
if (screens.length !== 32) {
  throw new Error(`Expected 32 screens, received ${screens.length}`);
}
if (states.length !== 24) {
  throw new Error(`Expected 24 shared states, received ${states.length}`);
}

const splitIds = (value, expression) =>
  [...new Set((value.match(expression) ?? []).map((item) => item.trim()))];

const accountForPolicy = (policy) => {
  if (/GUEST/i.test(policy)) return "ACC-GUEST-01";
  if (/RESOURCE_OWNER|ACCOUNT_OWNER/i.test(policy)) return "ACC-OWNER-01";
  if (/NOTIFICATION_TARGET/i.test(policy)) return "ACC-OWNER-01";
  if (/AUTHENTICATED/i.test(policy)) return "ACC-VIEWER-01";
  if (/PUBLIC_READ/i.test(policy)) return "ACC-GUEST-01";
  if (/OS_PERMISSION|EXTERNAL_CAPABILITY/i.test(policy)) return "ACC-VIEWER-01";
  return "ACC-VIEWER-01";
};

const deniedAccountForPolicy = (policy) => {
  if (/RESOURCE_OWNER|ACCOUNT_OWNER/i.test(policy)) return "ACC-OTHER-01";
  if (/AUTHENTICATED|NOTIFICATION_TARGET/i.test(policy)) return "ACC-GUEST-01";
  if (/GUEST/i.test(policy)) return "ACC-OWNER-01";
  return "ACC-VIEWER-01";
};

const moduleDataIds = (module) => {
  const normalized = module.toLowerCase();
  if (normalized.includes("rescue")) {
    return ["RC-OPEN-OWNER-01", "MEDIA-RESCUE-WEBP-01", "LOC-HCMC-BLURRED-01"];
  }
  if (normalized.includes("adoption")) {
    return ["ADOPT-LISTING-OPEN-01", "ADOPT-REQUEST-DRAFT-01", "CHAT-THREAD-01"];
  }
  if (normalized.includes("vet")) return ["VET-HCMC-01", "LOC-HCMC-BLURRED-01"];
  if (normalized.includes("health")) return ["PET-GOLDEN-01", "HEALTH-EVENT-01"];
  if (normalized.includes("notification")) return ["NOTIF-UNREAD-01"];
  if (normalized.includes("auth") || normalized.includes("onboarding")) {
    return ["AUTH-VALID-01", "AUTH-INVALID-01"];
  }
  if (normalized.includes("pet") || normalized.includes("profile")) {
    return ["PET-GOLDEN-01", "PREF-DEFAULTS-01"];
  }
  return ["ACC-VIEWER-01"];
};

const automationClassForImpact = (impactId) => {
  const number = Number(impactId.slice(-3));
  if (impactId.startsWith("P1-")) {
    return number <= 22 ? "Automated + Android manual" : "Android manual";
  }
  return "Automated + Android manual";
};

const primaryCases = traceability.map((impact, index) => {
  const screenIds = splitIds(
    `${impact["Source screen"]}; ${impact["Target screen / module"]}`,
    /P[12]-\d{2}/g,
  );
  const stateIds = splitIds(
    `${impact["Canonical State ID(s)"]}; ${impact["Fallback State ID(s)"]}`,
    /ST-\d{2}/g,
  );
  const dataIds = [
    accountForPolicy(impact["Permission policy"]),
    ...moduleDataIds(impact.Module),
  ];
  return {
    tcId: `TC-IMP-${String(index + 1).padStart(3, "0")}-P`,
    title: `${impact.impactId} - ${impact["Trigger / Action"]} reaches ${impact["Target screen / module"]}`,
    linkedReqIds: impact.impactId,
    screenIds: screenIds.join("; "),
    impactIds: impact.impactId,
    stateIds: stateIds.join("; "),
    phase: impact.Phase === "phase1" ? "Phase 1" : "Phase 2",
    module: impact.Module,
    priority: impact.Priority,
    testType: "Functional; Integration; Regression",
    technique: "Use Case / E2E; State Transition",
    coverageDimension: "Main flow; navigation; data propagation",
    automationStatus: automationClassForImpact(impact.impactId),
    owner: "Android QA",
    executionOrder: index + 1,
    preconditions: `Use the Day 66 signed Android build. Reset the synthetic fixture set. Use ${accountForPolicy(
      impact["Permission policy"],
    )} and keep network online unless the case says otherwise.`,
    testDataIds: [...new Set(dataIds)].join("; "),
    testSteps: [
      "1. Install or reset the exact Day 66 Android build and record its SHA-256.",
      `2. Sign in with ${accountForPolicy(
        impact["Permission policy"],
      )} or stay signed out when that profile is guest.`,
      `3. Open ${impact["Source screen"]} at ${impact["Source route"]}.`,
      `4. Perform: ${impact["Trigger / Action"]}.`,
      `5. Verify ${impact["Target screen / module"]}, the route ${impact["Canonical target route(s)"]}, and the propagated state; then capture evidence.`,
    ].join("\n"),
    expectedResult: [
      `5.1 The action is available only under ${impact["Permission policy"]}.`,
      `5.2 The app reaches ${impact["Target screen / module"]} through ${impact["Canonical target route(s)"]}.`,
      `5.3 The passed data is exactly: ${impact["Data passed"] || "no unintended payload"}.`,
      `5.4 Regression expectation holds: ${impact["Regression impact"]}.`,
    ].join("\n"),
    cleanup: "Return to the root tab, remove records created by this case, and restore the frozen seed snapshot.",
    buildSha: "DAY66_BUILD_SHA_REQUIRED_BEFORE_EXECUTION",
    deviceProfile: "DAY66_ANDROID_DEVICE_PROFILE",
    evidencePath: `output-evidence/day67-day73/${impact.impactId}/`,
    defectId: "NONE_PRE_EXECUTION",
    executionStatus: "NOT_EXECUTED",
    notes: `Source ${impact["Source workbook"]} / ${impact["Source sheet"]} row ${impact["Source row"]}.`,
  };
});

const criticalImpacts = traceability.filter((impact) =>
  ["P0", "P1"].includes(impact.Priority),
);
const negativeCases = criticalImpacts.map((impact, index) => {
  const screenIds = splitIds(
    `${impact["Source screen"]}; ${impact["Target screen / module"]}`,
    /P[12]-\d{2}/g,
  );
  const stateIds = splitIds(
    `${impact["Canonical State ID(s)"]}; ${impact["Fallback State ID(s)"]}`,
    /ST-\d{2}/g,
  );
  const deniedAccount = deniedAccountForPolicy(impact["Permission policy"]);
  const negativeMode = /PUBLIC_READ|OS_PERMISSION|EXTERNAL_CAPABILITY/i.test(
    impact["Permission policy"],
  )
    ? "disable the required device capability or network dependency"
    : `use ${deniedAccount}`;
  return {
    tcId: `TC-IMP-${impact.impactId.replaceAll("-", "")}-N`,
    title: `${impact.impactId} - reject unauthorized or failed ${impact["Trigger / Action"]}`,
    linkedReqIds: impact.impactId,
    screenIds: screenIds.join("; "),
    impactIds: impact.impactId,
    stateIds: stateIds.join("; "),
    phase: impact.Phase === "phase1" ? "Phase 1" : "Phase 2",
    module: impact.Module,
    priority: impact.Priority,
    testType: "Negative; Security; Regression",
    technique: "Decision Table; Error Guessing; Negative",
    coverageDimension: "Permission; failure; recovery",
    automationStatus: "Automated + Android manual",
    owner: "Android QA",
    executionOrder: 100 + index + 1,
    preconditions: `Use the Day 66 signed Android build. Reset the frozen seed. For this negative case, ${negativeMode}.`,
    testDataIds: [
      deniedAccount,
      ...moduleDataIds(impact.Module),
      "NET-OFFLINE-01",
    ].join("; "),
    testSteps: [
      "1. Reset the app and frozen fixtures; record build SHA and device profile.",
      `2. Prepare the negative condition: ${negativeMode}.`,
      `3. Open ${impact["Source screen"]} at ${impact["Source route"]}.`,
      `4. Attempt: ${impact["Trigger / Action"]}.`,
      "5. Verify the action is blocked or recoverable, no protected state changes, and capture UI plus logcat/API evidence.",
    ].join("\n"),
    expectedResult: [
      `5.1 The client follows ${impact["Permission policy"]} and never exposes a successful protected action.`,
      `5.2 The backend or external capability rejects safely; no unauthorized record is created or changed.`,
      `5.3 The UI uses one of ${impact["Fallback State ID(s)"] || "the documented recoverable error states"} and retains safe draft/context.`,
      `5.4 Returning online or using an allowed account makes retry possible without stale state.`,
    ].join("\n"),
    cleanup: "Restore online state and permissions, sign out the negative actor, and restore the frozen seed snapshot.",
    buildSha: "DAY66_BUILD_SHA_REQUIRED_BEFORE_EXECUTION",
    deviceProfile: "DAY66_ANDROID_DEVICE_PROFILE",
    evidencePath: `output-evidence/day67-day73/${impact.impactId}-negative/`,
    defectId: "NONE_PRE_EXECUTION",
    executionStatus: "NOT_EXECUTED",
    notes: "Mandatory negative coverage for every P0/P1 impact.",
  };
});

const stateCases = states.map((state, index) => {
  const screenIds = splitIds(
    `${state.phaseCoverage.phase1}; ${state.phaseCoverage.phase2}`,
    /P[12]-\d{2}/g,
  );
  const primaryScreen = screenIds[0] ?? "P1-07";
  return {
    tcId: `TC-${state.stateId}`,
    title: `${state.stateId} - ${state.name}`,
    linkedReqIds: state.stateId,
    screenIds: screenIds.join("; "),
    impactIds: "",
    stateIds: state.stateId,
    phase:
      state.phaseCoverage.phase1 !== "Not linked" &&
      state.phaseCoverage.phase2 !== "Not linked"
        ? "Cross-phase"
        : state.phaseCoverage.phase1 !== "Not linked"
          ? "Phase 1"
          : "Phase 2",
    module: "Shared State",
    priority: ["ST-01", "ST-02", "ST-11", "ST-12", "ST-15", "ST-16"].includes(
      state.stateId,
    )
      ? "P0"
      : "P1",
    testType: "Negative; State; Regression",
    technique: "State Transition; Error Guessing",
    coverageDimension: "Shared state; recovery; persistence",
    automationStatus: "Automated + Android manual",
    owner: "Android QA",
    executionOrder: 200 + index + 1,
    preconditions: `Use the Day 66 signed build and the frozen test data. Prepare ${primaryScreen} with a stable baseline before triggering the state.`,
    testDataIds: "ACC-OWNER-01; NET-OFFLINE-01; LOC-HCMC-BLURRED-01",
    testSteps: [
      "1. Reset the app and frozen fixture snapshot.",
      `2. Open ${primaryScreen} and wait until its stable content is visible.`,
      `3. Trigger the documented condition: ${state.trigger}.`,
      `4. Observe ${state.stateId}, then use its recovery action.`,
      "5. Verify recovery, back navigation and process-restart behavior; capture screenshot and logcat.",
    ].join("\n"),
    expectedResult: [
      `5.1 The UI renders ${state.stateId} (${state.name}) without exposing stale or private data.`,
      `5.2 Expected behavior is measurable: ${state.expectedBehavior}`,
      "5.3 Recovery returns to a valid current state and does not duplicate writes.",
      "5.4 Reopening the app preserves only the state documented for persistence.",
    ].join("\n"),
    cleanup: "Remove the injected failure, restore online/permission state, and reset the seed snapshot.",
    buildSha: "DAY66_BUILD_SHA_REQUIRED_BEFORE_EXECUTION",
    deviceProfile: "DAY66_ANDROID_DEVICE_PROFILE",
    evidencePath: `output-evidence/day71/states/${state.stateId}/`,
    defectId: "NONE_PRE_EXECUTION",
    executionStatus: "NOT_EXECUTED",
    notes: `${state.phaseCoverage.phase1}; ${state.phaseCoverage.phase2}`,
  };
});

const crossCuttingSpecs = [
  {
    id: "TC-X-001",
    title: "Accessibility - 320dp and text scale 2.0 critical journeys",
    req: "P1-IM-001; P1-IM-011; P1-IM-017; P2-IM-001; P2-IM-016; P2-IM-026",
    screens: "P1-01; P1-08; P1-12; P2-01; P2-09; P2-15",
    type: "Accessibility; Regression",
    dimension: "A11y; responsive; text scale",
    technique: "Pairwise; Boundary Value Analysis",
    data: "ACC-OWNER-01; DEVICE-COMPACT-01",
  },
  {
    id: "TC-X-002",
    title: "TalkBack focus order, labels and 48dp targets on primary journeys",
    req: "P1-IM-002; P1-IM-008; P1-IM-012; P2-IM-002; P2-IM-018; P2-IM-024",
    screens: "P1-02; P1-07; P1-08; P2-01; P2-10; P2-14",
    type: "Accessibility; Manual",
    dimension: "TalkBack; semantics; touch target",
    technique: "Use Case / E2E",
    data: "ACC-OWNER-01; DEVICE-TALKBACK-01",
  },
  {
    id: "TC-X-003",
    title: "Media review, permission denial and upload retry",
    req: "P1-IM-010; P2-IM-005; P2-IM-011",
    screens: "P1-06; P2-02; P2-06",
    type: "Negative; Integration",
    dimension: "Media; permission; privacy",
    technique: "Decision Table; Error Guessing",
    data: "ACC-OWNER-01; MEDIA-RESCUE-WEBP-01; MEDIA-INVALID-01",
  },
  {
    id: "TC-X-004",
    title: "Location denied and map service fallback to list/manual selection",
    req: "P1-IM-012; P1-IM-015; P2-IM-004; P2-IM-006; P2-IM-014",
    screens: "P1-08; P1-10; P2-01; P2-02; P2-05",
    type: "Negative; Integration",
    dimension: "Location; permission; map",
    technique: "Decision Table; State Transition",
    data: "ACC-VIEWER-01; LOC-HCMC-BLURRED-01; DEVICE-LOCATION-DENIED-01",
  },
  {
    id: "TC-X-005",
    title: "Offline draft and process-restart persistence",
    req: "P1-IM-010; P1-IM-018; P2-IM-007; P2-IM-020; P2-IM-026",
    screens: "P1-06; P1-13; P2-03; P2-11; P2-15",
    type: "Negative; Lifecycle; Regression",
    dimension: "Offline; restart; persistence",
    technique: "State Transition; Error Guessing",
    data: "ACC-OWNER-01; NET-OFFLINE-01; PET-GOLDEN-01",
  },
  {
    id: "TC-X-006",
    title: "Notification unread, deep-link target and preference suppression",
    req: "P1-IM-020; P1-IM-021; P2-IM-024; P2-IM-025",
    screens: "P1-15; P1-16; P2-14; P2-16",
    type: "Functional; Integration; Regression",
    dimension: "Notification; deep link; preference",
    technique: "Decision Table; Use Case / E2E",
    data: "ACC-OWNER-01; NOTIF-UNREAD-01; PREF-DEFAULTS-01",
  },
  {
    id: "TC-X-007",
    title: "Owner/viewer/participant authorization boundary",
    req: "P1-IM-007; P1-IM-016; P2-IM-010; P2-IM-020; P2-IM-021; P2-IM-028",
    screens: "P1-05; P1-11; P2-07; P2-11; P2-12; P2-16",
    type: "Security; Negative; Integration",
    dimension: "Role; owner; participant",
    technique: "Decision Table; Pairwise",
    data: "ACC-OWNER-01; ACC-OTHER-01; ACC-ADOPTER-01; ACC-SHELTER-01",
  },
  {
    id: "TC-X-008",
    title: "Five-tab branch restoration and deep-link returnTo",
    req: "P1-IM-002; P1-IM-011; P1-IM-017; P1-IM-022; P2-IM-001",
    screens: "P1-07; P1-08; P1-12; P1-16; P2-01",
    type: "Navigation; Lifecycle; Regression",
    dimension: "Router; branch state; deep link",
    technique: "State Transition; Use Case / E2E",
    data: "ACC-OWNER-01; PET-GOLDEN-01; VET-HCMC-01",
  },
];

const crossCuttingCases = crossCuttingSpecs.map((spec, index) => ({
  tcId: spec.id,
  title: spec.title,
  linkedReqIds: spec.req,
  screenIds: spec.screens,
  impactIds: spec.req,
  stateIds: "",
  phase: "Cross-phase",
  module: "Cross-cutting",
  priority: "P0",
  testType: spec.type,
  technique: spec.technique,
  coverageDimension: spec.dimension,
  automationStatus: spec.type.includes("Manual")
    ? "Android manual"
    : "Automated + Android manual",
  owner: "Android QA",
  executionOrder: 300 + index + 1,
  preconditions:
    "Use the Day 66 signed build, frozen fixtures, and the Android device capability named in Test Data IDs.",
  testDataIds: spec.data,
  testSteps: [
    "1. Reset the app and record the exact build SHA/device profile.",
    "2. Seed the listed accounts and records from the frozen manifest.",
    "3. Configure the requested accessibility, permission, network or lifecycle condition.",
    `4. Run the journey: ${spec.title}.`,
    "5. Compare UI, persisted state and logs with the linked requirements; capture evidence.",
  ].join("\n"),
  expectedResult: [
    "5.1 Every linked screen remains operable and no critical text/action is clipped or unreachable.",
    "5.2 Permission, role, network and lifecycle boundaries fail closed and recover deterministically.",
    "5.3 No duplicate write, stale branch, private-data leak or missing notification/deep-link state occurs.",
    "5.4 Evidence includes timestamped screenshot/video and relevant logcat/API details.",
  ].join("\n"),
  cleanup: "Restore default text scale, permissions and network; reset the frozen seed snapshot.",
  buildSha: "DAY66_BUILD_SHA_REQUIRED_BEFORE_EXECUTION",
  deviceProfile: "DAY66_ANDROID_DEVICE_PROFILE",
  evidencePath: `output-evidence/day71/cross-cutting/${spec.id}/`,
  defectId: "NONE_PRE_EXECUTION",
  executionStatus: "NOT_EXECUTED",
  notes: "Cross-cutting Day 65 testcase.",
}));

const testCases = [
  ...primaryCases,
  ...negativeCases,
  ...stateCases,
  ...crossCuttingCases,
];

const requirements = [
  ...traceability.map((impact) => ({
    reqId: impact.impactId,
    category: "Impact",
    phase: impact.Phase === "phase1" ? "Phase 1" : "Phase 2",
    priority: impact.Priority,
    source: `${impact["Source workbook"]} / ${impact["Source sheet"]} row ${impact["Source row"]}`,
    statement: `When ${impact["Trigger / Action"]} from ${impact["Source screen"]}, the system reaches ${impact["Target screen / module"]} and preserves: ${impact["Regression impact"]}`,
    businessRule: impact["Permission policy"],
    actor: impact["SRS permission rule"],
    primaryFlow: `${impact["Source route"]} -> ${impact["Canonical target route(s)"]}`,
    exceptionFlow: impact["Fallback State ID(s)"],
    testability: "Testable now",
  })),
  ...states.map((state) => ({
    reqId: state.stateId,
    category: "Shared State",
    phase:
      state.phaseCoverage.phase1 !== "Not linked" &&
      state.phaseCoverage.phase2 !== "Not linked"
        ? "Cross-phase"
        : state.phaseCoverage.phase1 !== "Not linked"
          ? "Phase 1"
          : "Phase 2",
    priority: ["ST-01", "ST-02", "ST-11", "ST-12", "ST-15", "ST-16"].includes(
      state.stateId,
    )
      ? "P0"
      : "P1",
    source: "docs/architecture/pawmate_state_navigation_permission_v1.json",
    statement: `When ${state.trigger}, the system renders ${state.name} and ${state.expectedBehavior}`,
    businessRule: "Shared deterministic state and recovery contract",
    actor: "Applicable documented roles",
    primaryFlow: `${state.trigger} -> ${state.name}`,
    exceptionFlow: state.expectedBehavior,
    testability: "Testable now",
  })),
];

const testcaseIdsForReq = (reqId) =>
  testCases
    .filter((testCase) =>
      splitIds(testCase.linkedReqIds, /(?:P[12]-IM-\d{3}|ST-\d{2})/g).includes(
        reqId,
      ),
    )
    .map((testCase) => testCase.tcId);

const traceabilityRows = requirements.map((requirement) => {
  const linked = testcaseIdsForReq(requirement.reqId);
  const positive = linked.filter((id) => /-P$|TC-ST-|TC-X-/.test(id));
  const negative = linked.filter((id) => /-N$|TC-ST-|TC-X-/.test(id));
  return {
    reqId: requirement.reqId,
    priority: requirement.priority,
    category: requirement.category,
    testcaseIds: linked.join("; "),
    testcaseCount: linked.length,
    positiveCoverage: positive.length > 0 ? "YES" : "NO",
    negativeCoverage:
      ["P0", "P1"].includes(requirement.priority)
        ? negative.length > 0
          ? "YES"
          : "NO"
        : "N/A",
    mappingStatus:
      linked.length > 0 &&
      (requirement.priority === "P2" || negative.length > 0)
        ? "MAPPED"
        : "UNMAPPED",
  };
});

const screenCoverageRows = screens.map((screen) => {
  const impactIds = splitIds(screen["Impact ID(s)"], /P[12]-IM-\d{3}/g);
  const stateIds = splitIds(screen["State Coverage ID(s)"], /ST-\d{2}/g);
  const linked = testCases.filter((testCase) => {
    const caseScreens = splitIds(testCase.screenIds, /P[12]-\d{2}/g);
    const caseImpacts = splitIds(testCase.impactIds, /P[12]-IM-\d{3}/g);
    return (
      caseScreens.includes(screen["Screen code"]) ||
      impactIds.some((id) => caseImpacts.includes(id))
    );
  });
  return {
    screenId: screen["Screen code"],
    screenName: screen["Screen name"],
    phase: screen.Phase,
    route: screen["Canonical route"],
    impactIds: impactIds.join("; "),
    stateIds: stateIds.join("; "),
    testcaseIds: linked.map((testCase) => testCase.tcId).join("; "),
    testcaseCount: linked.length,
    mappingStatus: linked.length > 0 ? "MAPPED" : "UNMAPPED",
  };
});

const testData = [
  ["ACC-GUEST-01", "Account", "Guest", "No session", "Public/auth entry only", "No secret stored"],
  ["ACC-OWNER-01", "Account", "Owner", "qa.owner.01@pawmate.test", "Owns pet/rescue/preferences", "Credential ref PAWMATE_QA_OWNER_01"],
  ["ACC-VIEWER-01", "Account", "Authenticated viewer", "qa.viewer.01@pawmate.test", "No owned resource", "Credential ref PAWMATE_QA_VIEWER_01"],
  ["ACC-OTHER-01", "Account", "Non-owner", "qa.other.01@pawmate.test", "Negative owner checks", "Credential ref PAWMATE_QA_OTHER_01"],
  ["ACC-ADOPTER-01", "Account", "Adopter", "qa.adopter.01@pawmate.test", "Can request open listing", "Credential ref PAWMATE_QA_ADOPTER_01"],
  ["ACC-SHELTER-01", "Account", "Shelter participant", "qa.shelter.01@pawmate.test", "Owns adoption listing/chat", "Credential ref PAWMATE_QA_SHELTER_01"],
  ["PET-GOLDEN-01", "Pet", "Golden test pet", "name=Kem; breed=Golden; ageYears=2", "Owned by ACC-OWNER-01", "Synthetic"],
  ["HEALTH-EVENT-01", "Health", "Vaccination event", "eventAt=2026-07-01T03:30:00Z", "Owned PET-GOLDEN-01", "UTC fixed clock"],
  ["VET-HCMC-01", "Vet", "Test clinic", "public fixture vet-01", "Has phone and approximate coordinates", "Synthetic"],
  ["RC-OPEN-OWNER-01", "Rescue", "Open owner case", "caseId=rescue-case-owner-01", "Owner ACC-OWNER-01", "Approximate public location only"],
  ["RC-OPEN-VIEWER-01", "Rescue", "Open public case", "caseId=rescue-case-viewer-01", "Owner ACC-OTHER-01", "No exact address/phone"],
  ["ADOPT-LISTING-OPEN-01", "Adoption", "Open listing", "listingId=adopt-listing-01", "Owner ACC-SHELTER-01", "Requestable by ACC-ADOPTER-01"],
  ["ADOPT-REQUEST-DRAFT-01", "Adoption", "Request draft", "listingId=adopt-listing-01", "Applicant ACC-ADOPTER-01", "Consent initially false"],
  ["CHAT-THREAD-01", "Chat", "Participant thread", "threadId=chat-thread-01", "Participants adopter+shelter", "Non-participant denied"],
  ["NOTIF-UNREAD-01", "Notification", "Unread deep link", "notificationId=notif-01; target=/health", "Owner ACC-OWNER-01", "Synthetic"],
  ["PREF-DEFAULTS-01", "Preference", "Privacy/notification defaults", "privacy=true/true/true; quietHours=22:00-07:00", "Owner ACC-OWNER-01", "Versioned fixture"],
  ["MEDIA-RESCUE-WEBP-01", "Media", "Valid WebP", "mobile/test/fixtures/rescue/lulu-rescue-test-fixture.webp", "Image fixture", "Repository fixture"],
  ["MEDIA-INVALID-01", "Media", "Invalid file", "synthetic zero-byte application/octet-stream", "Negative upload", "Generate only in test temp"],
  ["LOC-HCMC-BLURRED-01", "Location", "Approximate HCMC area", "lat=10.776; lng=106.700; public precision=2 decimals", "Map/list tests", "No real private address"],
  ["NET-OFFLINE-01", "Network", "Offline profile", "airplane mode or network disabled", "Recovery/persistence", "Device state"],
  ["DEVICE-COMPACT-01", "Device", "Compact accessibility", "320x568; textScale=2.0", "Responsive/a11y", "Emulator profile"],
  ["DEVICE-TALKBACK-01", "Device", "TalkBack enabled", "Android API 34; TalkBack on", "Manual accessibility", "Emulator profile"],
  ["DEVICE-LOCATION-DENIED-01", "Device", "Location denied", "permission=denied; service=off", "Map/location fallback", "Emulator profile"],
  ["AUTH-VALID-01", "Auth", "Valid login profile", "qa.owner.01@pawmate.test", "Login/OTP happy path", "Credential ref only"],
  ["AUTH-INVALID-01", "Auth", "Invalid login profile", "invalid-format and wrong-password partitions", "Negative auth", "No real credential"],
].map(([dataId, category, profile, values, scope, privacy]) => ({
  dataId,
  category,
  profile,
  values,
  scope,
  privacy,
  resetRule: "Restore Day 65 frozen seed after each destructive testcase.",
  status: "FROZEN",
}));

const testDataManifest = {
  schemaVersion: 1,
  day: 65,
  status: "FROZEN",
  frozenAt: "2026-07-30T10:45:00+07:00",
  containsTestDataOnly: true,
  realPersonalData: false,
  exactPrivateLocation: false,
  credentialPolicy:
    "The repository stores credential references only; secrets remain in the Day 66 test environment.",
  clock: "UTC fixed; Asia/Bangkok display timezone where device locale requires it",
  locale: "vi-VN",
  data: testData,
};

const unmappedRequirements = traceabilityRows.filter(
  (row) => row.mappingStatus !== "MAPPED",
);
const unmappedCritical = unmappedRequirements.filter((row) =>
  ["P0", "P1"].includes(row.priority),
);
const unmappedScreens = screenCoverageRows.filter(
  (row) => row.mappingStatus !== "MAPPED",
);
if (unmappedRequirements.length > 0) {
  throw new Error(
    `Unmapped requirements: ${unmappedRequirements.map((row) => row.reqId).join(", ")}`,
  );
}
if (unmappedCritical.length > 0) {
  throw new Error(
    `Unmapped P0/P1: ${unmappedCritical.map((row) => row.reqId).join(", ")}`,
  );
}
if (unmappedScreens.length > 0) {
  throw new Error(
    `Unmapped screens: ${unmappedScreens.map((row) => row.screenId).join(", ")}`,
  );
}

fs.mkdirSync(outputDir, { recursive: true });
fs.mkdirSync(testDataDir, { recursive: true });
const manifestText = `${JSON.stringify(testDataManifest, null, 2)}\n`;
fs.writeFileSync(
  path.join(testDataDir, "day65_test_data_manifest.json"),
  manifestText,
  "utf8",
);

const workbookData = {
  schemaVersion: 1,
  day: 65,
  generatedAt: "2026-07-30T10:45:00+07:00",
  sourceFiles: [
    "docs/product/srs_v031_day37_38_update_2026-07-22/PawMate_SRS_Phase1_22-07-2026_v1.1.xlsx",
    "docs/product/srs_v031_day37_38_update_2026-07-22/PawMate_SRS_Phase2_22-07-2026_v1.1.xlsx",
    "docs/qa/pawmate_traceability_matrix_v1.csv",
    "docs/qa/pawmate_screen_state_traceability_v1.csv",
    "docs/architecture/pawmate_state_navigation_permission_v1.json",
    "docs/engineering/day64_phase2_full_regression_status.md",
  ],
  counts: {
    testcases: testCases.length,
    impacts: traceability.length,
    states: states.length,
    requirements: requirements.length,
    screens: screens.length,
    criticalImpacts: criticalImpacts.length,
    testDataProfiles: testData.length,
    unmappedRequirements: unmappedRequirements.length,
    unmappedCritical: unmappedCritical.length,
    unmappedScreens: unmappedScreens.length,
  },
  testDataManifestSha256: sha256(Buffer.from(manifestText)),
  testCases,
  requirements,
  traceabilityRows,
  screenCoverageRows,
  testData,
  executionOrder: [
    {
      order: 1,
      day: 66,
      scope: "Toolchain, install and smoke",
      owner: "Android QA",
      testcaseSelector: "TC-X-002; TC-X-008 plus smoke subset",
      exit: "Build/install/launch/connectivity evidence",
    },
    {
      order: 2,
      day: 67,
      scope: "Phase 1 emulator regression",
      owner: "Android QA",
      testcaseSelector: "Phase = Phase 1 plus shared states",
      exit: "16 screens and 22 impacts executed",
    },
    {
      order: 3,
      day: 69,
      scope: "Phase 2 emulator regression",
      owner: "Android QA",
      testcaseSelector: "Phase = Phase 2 plus shared states",
      exit: "16 screens and 28 impacts executed",
    },
    {
      order: 4,
      day: 71,
      scope: "Edge, accessibility and lifecycle",
      owner: "Android QA",
      testcaseSelector: "TC-ST-* and TC-X-*",
      exit: "Permission/offline/media/location/notification/a11y/lifecycle complete",
    },
    {
      order: 5,
      day: 73,
      scope: "Cross-phase 50-impact regression",
      owner: "QA Lead",
      testcaseSelector: "All P0/P1 plus representative P2",
      exit: "50/50 impacts and no open release-blocking defect",
    },
  ],
};

fs.writeFileSync(
  path.join(outputDir, "day65-workbook-data.json"),
  `${JSON.stringify(workbookData, null, 2)}\n`,
  "utf8",
);

console.log(
  JSON.stringify(
    {
      status: "PASS",
      ...workbookData.counts,
      testDataManifestSha256: workbookData.testDataManifestSha256,
    },
    null,
    2,
  ),
);
