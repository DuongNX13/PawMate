import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "../../..");

const expectedHashes = {
  "backend/package-lock.json":
    "393467928C0965B259B57BDAA70FAE31561C4CCFF62818830A2884DA5C6164E0",
  "backend/prisma/schema.prisma":
    "95E921A557509ADD965226F4C10A0F63358FAD0BA45E46FFC6F61E99E11C4A65",
  "backend/prisma/sql/day50_adoption_foundation_patch.sql":
    "57ABAA54F39B6A4CD37DBCA2C63080D251272DC116B87D5AC7F8C6F4B84BA172",
  "backend/prisma/sql/day50_adoption_postflight.sql":
    "58F1969BBC905EF113D6E2E34298DAD1881166392DCD9AC6031ADAA919E7BF5C",
  "backend/prisma/sql/day50_adoption_preflight.sql":
    "A55B2C1D578A08033487A17A0AB5B0F10ECF96C9654EE5969B70676E64BE2C93",
  "backend/prisma/sql/day50_adoption_rollback.sql":
    "EC61345EA61A6BE99CB1B9228EF6F654E6A6BB3F3A480D641AF1BC7AD8D4E8EE",
  "backend/prisma/sql/day50_adoption_seed.sql":
    "142B9A0CCDFE74F2DA28CB21D80533BBA60B6CBB80DFEF661CFE688EA7547C3F",
  "backend/prisma/sql/day51_adoption_chat_monotonic_hardening.sql":
    "1991AE980B31BBB2A44849FEFCB64A7B23F6ED41FCF16AD56D545FE5A7B54C68",
  "backend/prisma/sql/day51_adoption_chat_patch.sql":
    "FEE336F9812B2C17DDE5B68133BE8270EE52BA59DFF79B2C55E708BE724A9246",
  "backend/prisma/sql/day51_adoption_chat_postflight.sql":
    "350091B7B43EE47A75ADD4F5E523C95FB9EA766837D6BC46543ED826EACED71B",
  "backend/prisma/sql/day51_adoption_chat_preflight.sql":
    "1C942A25CEBF7E2C4035ABEA50CFDC63B000A691862495EE606031EE989C4DF9",
  "backend/prisma/sql/day51_adoption_chat_rollback.sql":
    "50920BE67816DDF5E6493F76DAA6EF021B41EB49201044DBFD0ADC20CB0E74CC",
  "backend/prisma/sql/day51_adoption_chat_seed.sql":
    "79E8548FACE7BC64CB122632ECF922704F22B84E1246FD266635CC0F42FDADA7",
  "docs/architecture/pawmate_api_contract_v1.json":
    "B6031A4013405477516836C58436E640964BF3517374408E921C6F88F79A70F2",
  "docs/engineering/phase2_route_data_contract.json":
    "997CE38F374F51CD6ABC4A68CE274ED2691658ADF462761C9DA4F85EB62F1B0D",
};

const expectedEndpoints = [
  "GET /adoption/listings authenticated",
  "GET /adoption/listings/:listingId authenticated",
  "POST /adoption/listings/:listingId/decisions adopter",
  "POST /adoption/listings/:listingId/requests adopter",
  "GET /adoption/chat/:threadId participant",
  "POST /adoption/chat/:threadId/messages participant",
  "PUT /adoption/chat/:threadId/read participant",
].sort();

const expectedMobileRoutes = [
  "/adoption",
  "/adoption/:listingId",
  "/adoption/:listingId/request",
  "/adoption/chat/:threadId",
].sort();

const sha256 = (filePath) =>
  crypto
    .createHash("sha256")
    .update(fs.readFileSync(filePath))
    .digest("hex")
    .toUpperCase();

const readJson = (relativePath) =>
  JSON.parse(
    fs
      .readFileSync(path.join(repoRoot, relativePath), "utf8")
      .replace(/^\uFEFF/, ""),
  );

const actualHashes = Object.fromEntries(
  Object.entries(expectedHashes).map(([relativePath, expected]) => {
    const actual = sha256(path.join(repoRoot, relativePath));
    if (actual !== expected) {
      throw new Error(
        `DAY53_CONTRACT_HASH_DRIFT: ${relativePath} expected ${expected}, got ${actual}`,
      );
    }
    return [relativePath, actual];
  }),
);

const apiContract = readJson("docs/architecture/pawmate_api_contract_v1.json");
const apiEndpoints = apiContract.endpoints
  .filter((endpoint) => endpoint.path.startsWith("/adoption"))
  .map((endpoint) => `${endpoint.method} ${endpoint.path} ${endpoint.auth}`)
  .sort();

const routeDataContract = readJson(
  "docs/engineering/phase2_route_data_contract.json",
);
const adoptionModule = routeDataContract.modules?.adoption;
const routeEndpoints = adoptionModule?.backendEndpoints
  ?.map((endpoint) => `${endpoint.method} ${endpoint.path} ${endpoint.auth}`)
  .sort();
const mobileRoutes = adoptionModule?.routes?.map((route) => route.path).sort();

const assertExact = (label, actual, expected) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `DAY53_${label}_DRIFT: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
};

assertExact("API_ENDPOINTS", apiEndpoints, expectedEndpoints);
assertExact("ROUTE_DATA_ENDPOINTS", routeEndpoints, expectedEndpoints);
assertExact("MOBILE_ROUTES", mobileRoutes, expectedMobileRoutes);

if (adoptionModule.status !== "day51-adoption-chat-backend-implemented") {
  throw new Error(
    `DAY53_ADOPTION_MODULE_STATUS_DRIFT: ${String(adoptionModule.status)}`,
  );
}

console.log(
  JSON.stringify(
    {
      verdict: "DAY53_ADOPTION_CONTRACT_STABILITY_PASS",
      hashesChecked: Object.keys(actualHashes).length,
      apiEndpoints: apiEndpoints.length,
      routeDataEndpoints: routeEndpoints.length,
      mobileRoutes: mobileRoutes.length,
      moduleStatus: adoptionModule.status,
      contractHashes: {
        api: actualHashes["docs/architecture/pawmate_api_contract_v1.json"],
        routeData:
          actualHashes["docs/engineering/phase2_route_data_contract.json"],
        prisma: actualHashes["backend/prisma/schema.prisma"],
        packageLock: actualHashes["backend/package-lock.json"],
      },
    },
    null,
    2,
  ),
);
