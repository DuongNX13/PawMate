const fs = require("node:fs");
const path = require("node:path");

process.env.DATABASE_URL ??=
  "postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public";
const root = path.resolve(__dirname, "../../..");
const { PrismaClient } = require(
  path.join(root, "backend", "node_modules", "@prisma", "client"),
);
const prisma = new PrismaClient();
const output = path.join(root, "output-evidence", "day73");
const runtime = JSON.parse(
  fs.readFileSync(path.join(output, "day73-runtime.json"), "utf8"),
);
const firstTeardown = JSON.parse(
  fs.readFileSync(path.join(output, "day73-teardown.json"), "utf8"),
);
const resultPath = path.join(output, "day73-teardown-remediation.json");
const testEmails = [
  "mobile-e2e-owner@pawmate.test",
  "qa.owner.01@pawmate.test",
];
const namePrefixes = [
  "Day21 Gate ",
  "Day6 Pet ",
  "Bap E2E ",
  "Day73 Adoption Fixture",
];

const counts = async (tx) => {
  const [
    pets,
    healthRecords,
    reminders,
    notifications,
    reviews,
    rescueCases,
    rescueComments,
    rescueStatusEvents,
    adoptionRequests,
    adoptionChatThreads,
    adoptionChatMessages,
  ] = await Promise.all([
    tx.pet.count(),
    tx.healthRecord.count(),
    tx.reminder.count(),
    tx.notification.count(),
    tx.review.count(),
    tx.rescueCase.count(),
    tx.rescueComment.count(),
    tx.rescueStatusEvent.count(),
    tx.adoptionRequest.count(),
    tx.adoptionChatThread.count(),
    tx.adoptionChatMessage.count(),
  ]);
  return {
    pets,
    health_records: healthRecords,
    reminders,
    notifications,
    reviews,
    rescue_cases: rescueCases,
    rescue_comments: rescueComments,
    rescue_status_events: rescueStatusEvents,
    adoption_requests: adoptionRequests,
    adoption_chat_threads: adoptionChatThreads,
    adoption_chat_messages: adoptionChatMessages,
  };
};

async function main() {
  if (firstTeardown.status !== "FAIL") {
    throw new Error("The immutable first teardown is not FAIL.");
  }
  const createdAtFloor = new Date(runtime.startedAt);
  if (Number.isNaN(createdAtFloor.getTime())) {
    throw new Error("Day 73 runtime start timestamp is invalid.");
  }
  const transactionResult = await prisma.$transaction(async (tx) => {
    const candidates = await tx.pet.findMany({
      where: {
        createdAt: { gte: createdAtFloor },
        user: { email: { in: testEmails } },
        OR: namePrefixes.map((prefix) => ({ name: { startsWith: prefix } })),
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        user: { select: { email: true } },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    if (candidates.length !== 3) {
      throw new Error(
        `Expected exactly three scoped leaked pets, found ${candidates.length}.`,
      );
    }
    const deletion = await tx.pet.deleteMany({
      where: { id: { in: candidates.map((candidate) => candidate.id) } },
    });
    const after = await counts(tx);
    return { candidates, deletedPets: deletion.count, after };
  });
  const baseline = runtime.fixtures.databaseBaseline;
  const drift = Object.entries(baseline)
    .filter(([key, value]) => Number(transactionResult.after[key]) !== Number(value))
    .map(([key, value]) => ({
      table: key,
      before: Number(value),
      after: Number(transactionResult.after[key]),
    }));
  const status =
    transactionResult.deletedPets === 3 && drift.length === 0 ? "PASS" : "FAIL";
  const result = {
    schemaVersion: 1,
    day: 73,
    status,
    remediatedAt: new Date().toISOString(),
    firstFailure: "output-evidence/day73/day73-teardown.json",
    scope: {
      createdAtFloor: createdAtFloor.toISOString(),
      testAccounts: testEmails,
      allowedNamePrefixes: namePrefixes,
    },
    candidates: transactionResult.candidates.map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      email: candidate.user.email,
      createdAt: candidate.createdAt.toISOString(),
    })),
    deletedPets: transactionResult.deletedPets,
    baseline,
    after: transactionResult.after,
    drift,
    productionDataTouched: false,
  };
  fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
  if (status !== "PASS") process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
