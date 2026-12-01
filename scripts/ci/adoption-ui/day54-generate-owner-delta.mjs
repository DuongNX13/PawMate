import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "../../..");
const contractPath = path.join(
  scriptDirectory,
  "day54-owner-delta-contract.json",
);

const normalizePath = (value) => value.replaceAll("\\", "/");
const readJson = (filePath) =>
  JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
const resolveRepoPath = (relativePath) =>
  path.join(repoRoot, ...normalizePath(relativePath).split("/"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const parseArgs = () => {
  const values = new Map();
  for (const argument of process.argv.slice(2)) {
    if (!argument.startsWith("--") || !argument.includes("=")) {
      throw new Error(
        `Invalid argument "${argument}". Use --name=value syntax.`,
      );
    }
    const separator = argument.indexOf("=");
    values.set(argument.slice(2, separator), argument.slice(separator + 1));
  }
  const mode = values.get("mode") ?? "audit";
  if (!["audit", "generate"].includes(mode)) {
    throw new Error("--mode must be audit or generate.");
  }
  return {
    mode,
    approve: values.get("approve") === "DAY54_OWNER_DELTA",
    approvedBy: values.get("approved-by")?.trim() ?? "",
    reason: values.get("reason")?.trim() ?? "",
  };
};

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: Object.hasOwn(options, "encoding") ? options.encoding : "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return result;
};

const runNodeJson = (relativeScript) => {
  const result = run(process.execPath, [resolveRepoPath(relativeScript)]);
  if (result.status !== 0) {
    throw new Error(
      `${relativeScript} failed with ${result.status}: ${result.stderr.trim()}`,
    );
  }
  return JSON.parse(result.stdout);
};

const runProtectedVerifier = (contract, extraArgs = []) =>
  run("powershell.exe", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    resolveRepoPath(contract.protectedVerifier),
    "-Mode",
    "Verify",
    "-RepoRoot",
    repoRoot,
    "-ConfigPath",
    resolveRepoPath(contract.protectedConfig),
    "-BaselineManifest",
    resolveRepoPath(contract.protectedBaseline),
    ...extraArgs,
  ]);

const observeProtectedDelta = (contract) => {
  const result = runProtectedVerifier(contract);
  if (result.status !== 2) {
    throw new Error(
      `Expected fail-closed protected verifier exit 2, got ${result.status}.`,
    );
  }
  const observed = JSON.parse(result.stdout);
  if (
    observed.status !== "FAIL" ||
    observed.reason !== "UNAPPROVED_PROTECTED_PATH_DELTA" ||
    !Array.isArray(observed.changes)
  ) {
    throw new Error("Protected verifier returned an unexpected payload.");
  }
  return observed;
};

const assertProtectedCarryForward = (contract, observed, prior) => {
  if (observed.removed !== 0) {
    throw new Error(
      `Protected path removal is forbidden; observed ${observed.removed}.`,
    );
  }
  if (observed.changes.length !== prior.changes.length) {
    throw new Error(
      `Protected delta count drifted: observed ${observed.changes.length}, expected ${prior.changes.length}.`,
    );
  }

  const priorByPath = new Map(
    prior.changes.map((change) => [change.path, change]),
  );
  const allowedAfterHashChanges = new Set(
    contract.allowedProtectedAfterHashChanges,
  );
  const changedAfterHashes = [];

  for (const change of observed.changes) {
    const previous = priorByPath.get(change.path);
    if (!previous) {
      throw new Error(`New protected Day 54 path is forbidden: ${change.path}`);
    }
    if (
      previous.changeType !== change.changeType ||
      previous.beforeSha256 !== change.beforeSha256
    ) {
      throw new Error(
        `Protected baseline semantics drifted for ${change.path}.`,
      );
    }
    if (previous.afterSha256 !== change.afterSha256) {
      changedAfterHashes.push(change.path);
    }
  }

  const unexpected = changedAfterHashes.filter(
    (item) => !allowedAfterHashChanges.has(item),
  );
  if (unexpected.length > 0) {
    throw new Error(
      `Unapproved protected after-hash changes: ${unexpected.join(", ")}.`,
    );
  }
  return changedAfterHashes.sort();
};

const gitStatusEntries = () => {
  const result = run(
    "git",
    ["status", "--porcelain=v1", "-z", "--untracked-files=all"],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`git status failed: ${result.stderr.trim()}`);
  }
  const parts = result.stdout.split("\0");
  const entries = [];
  for (let index = 0; index < parts.length; index += 1) {
    const item = parts[index];
    if (!item) continue;
    const status = item.slice(0, 2);
    if (status.includes("R") || status.includes("C")) {
      throw new Error(
        `Rename/copy status is not allowed in the Day 54 boundary: ${item.slice(3)}.`,
      );
    }
    const relativePath = normalizePath(item.slice(3));
    entries.push({
      path: relativePath,
      status,
      changeType:
        status === "??" || status.includes("A")
          ? "added"
          : status.includes("D")
            ? "removed"
            : "modified",
    });
  }
  return entries;
};

const isInDay54Scope = (contract, relativePath) =>
  contract.scopeExactPaths.includes(relativePath) ||
  contract.optionalChangedPaths.includes(relativePath) ||
  contract.scopePrefixes.some((prefix) => relativePath.startsWith(prefix));

const getHeadBytes = (relativePath) => {
  const result = run("git", ["show", `HEAD:${relativePath}`], {
    encoding: null,
  });
  return result.status === 0 ? result.stdout : null;
};

const buildExactChangeBoundary = (entries) =>
  entries
    .map((entry) => {
      const absolutePath = resolveRepoPath(entry.path);
      const beforeBytes = getHeadBytes(entry.path);
      const afterBytes =
        entry.changeType === "removed" ? null : fs.readFileSync(absolutePath);
      return {
        path: entry.path,
        changeType: entry.changeType,
        beforeSha256: beforeBytes === null ? null : sha256(beforeBytes),
        afterSha256: afterBytes === null ? null : sha256(afterBytes),
        bytes: afterBytes === null ? null : afterBytes.length,
      };
    })
    .sort((left, right) => left.path.localeCompare(right.path));

const assertDependencyHashes = (contract) => {
  const observed = {};
  for (const [relativePath, expected] of Object.entries(
    contract.expectedDependencyHashes,
  )) {
    const actual = sha256(fs.readFileSync(resolveRepoPath(relativePath)));
    if (actual !== expected.toLowerCase()) {
      throw new Error(
        `Day 54 dependency input drifted for ${relativePath}: expected ${expected}, got ${actual}.`,
      );
    }
    observed[relativePath] = actual;
  }
  return observed;
};

const auditDay54Scope = (contract) => {
  const statusEntries = gitStatusEntries();
  const scopedEntries = statusEntries.filter((entry) =>
    isInDay54Scope(contract, entry.path),
  );
  const allowed = new Set([
    ...contract.requiredChangedPaths,
    ...contract.optionalChangedPaths,
  ]);
  const unexpected = scopedEntries
    .map((entry) => entry.path)
    .filter((item) => !allowed.has(item))
    .sort();
  if (unexpected.length > 0) {
    throw new Error(
      `Day 54 scoped paths are not in the exact contract: ${unexpected.join(", ")}.`,
    );
  }
  const changed = new Set(scopedEntries.map((entry) => entry.path));
  const missing = contract.requiredChangedPaths
    .filter((item) => !changed.has(item))
    .sort();
  const removed = scopedEntries
    .filter((entry) => entry.changeType === "removed")
    .map((entry) => entry.path);
  if (removed.length > 0) {
    throw new Error(
      `Day 54 file removals are forbidden: ${removed.join(", ")}.`,
    );
  }
  return {
    entries: scopedEntries,
    missing,
    optionalChanged: contract.optionalChangedPaths
      .filter((item) => changed.has(item))
      .sort(),
  };
};

const verifyApprovedProtectedDelta = (contract, ownerDeltaPath) => {
  const result = runProtectedVerifier(contract, [
    "-OwnerDeltaManifest",
    ownerDeltaPath,
  ]);
  if (result.status !== 0) {
    throw new Error(
      `Protected owner-delta verification failed with ${result.status}: ${result.stdout.trim()} ${result.stderr.trim()}`,
    );
  }
  const verified = JSON.parse(result.stdout);
  if (
    verified.status !== "PASS_WITH_APPROVED_OWNER_DELTA" ||
    verified.approvedOwnerDelta !== true
  ) {
    throw new Error("Protected verifier rejected the exact owner delta.");
  }
  return verified;
};

const writeJson = (relativePath, value) => {
  const absolutePath = resolveRepoPath(relativePath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

const main = () => {
  const args = parseArgs();
  const contract = readJson(contractPath);
  const priorProtectedDelta = readJson(
    resolveRepoPath(contract.priorProtectedOwnerDelta),
  );
  const protectedObserved = observeProtectedDelta(contract);
  const protectedAfterHashChanges = assertProtectedCarryForward(
    contract,
    protectedObserved,
    priorProtectedDelta,
  );
  const contractStability = runNodeJson(contract.contractStabilityVerifier);
  if (contractStability.verdict !== "DAY53_ADOPTION_CONTRACT_STABILITY_PASS") {
    throw new Error("Frozen Adoption API/route/schema contract check failed.");
  }
  const dependencyHashes = assertDependencyHashes(contract);

  const scopeAudit = auditDay54Scope(contract);
  const exactChanges = buildExactChangeBoundary(scopeAudit.entries);
  const auditResult = {
    status: "PRECHECK_ONLY_NOT_APPROVED",
    day: 54,
    mode: args.mode,
    frozenContractVerdict: contractStability.verdict,
    dependencyHashes,
    protectedDeltaCount: protectedObserved.changes.length,
    protectedAfterHashChanges,
    exactScopedChanges: exactChanges.length,
    missingRequiredPaths: scopeAudit.missing,
    optionalChangedPaths: scopeAudit.optionalChanged,
    rebaseline: false,
    manifestWritten: false,
    passClaimed: false,
  };

  if (args.mode === "audit") {
    console.log(JSON.stringify(auditResult, null, 2));
    return;
  }

  if (!args.approve || !args.approvedBy || !args.reason) {
    throw new Error(
      "Generate mode requires --approve=DAY54_OWNER_DELTA, --approved-by, and --reason.",
    );
  }
  if (scopeAudit.missing.length > 0) {
    throw new Error(
      `Cannot generate: required Day 54 paths are missing from the exact change set: ${scopeAudit.missing.join(", ")}.`,
    );
  }

  const approvedAt = new Date();
  const expiresAt = new Date(approvedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  const baseline = readJson(resolveRepoPath(contract.protectedBaseline));
  const config = readJson(resolveRepoPath(contract.protectedConfig));
  const ownerDelta = {
    schemaVersion: 1,
    kind: "pawmate-protected-path-owner-delta",
    policyId: config.policyId,
    baselineId: baseline.baselineId,
    owner: "Codex lead / Day 54 Adoption UI lane",
    approvedBy: args.approvedBy,
    reason: args.reason,
    approvedAtUtc: approvedAt.toISOString(),
    expiresAtUtc: expiresAt.toISOString(),
    changes: protectedObserved.changes.map((change) => ({
      path: change.path,
      changeType: change.changeType,
      beforeSha256: change.beforeSha256 ?? null,
      afterSha256: change.afterSha256 ?? null,
    })),
  };
  const boundary = {
    schemaVersion: 1,
    kind: "pawmate-day54-exact-change-boundary",
    day: 54,
    status: "GENERATED_AWAITING_DAY54_EXIT",
    capturedAtUtc: approvedAt.toISOString(),
    approvedBy: args.approvedBy,
    approvalReason: args.reason,
    frozenContractVerdict: contractStability.verdict,
    dependencyHashes,
    protectedAfterHashChanges,
    rebaseline: false,
    changes: exactChanges,
  };

  const [boundaryOutput, observedOutput, ownerDeltaOutput, verificationOutput] =
    contract.generatedOutputs;
  writeJson(boundaryOutput, boundary);
  writeJson(observedOutput, protectedObserved);
  writeJson(ownerDeltaOutput, ownerDelta);
  const verified = verifyApprovedProtectedDelta(
    contract,
    resolveRepoPath(ownerDeltaOutput),
  );
  writeJson(verificationOutput, verified);

  console.log(
    JSON.stringify(
      {
        status: "GENERATED_AWAITING_DAY54_EXIT",
        day: 54,
        exactScopedChanges: exactChanges.length,
        protectedChanges: ownerDelta.changes.length,
        protectedAfterHashChanges,
        frozenContractVerdict: contractStability.verdict,
        protectedVerification: verified.status,
        rebaseline: false,
        finalManifestWritten: false,
        passClaimed: false,
        outputs: contract.generatedOutputs,
      },
      null,
      2,
    ),
  );
};

main();
