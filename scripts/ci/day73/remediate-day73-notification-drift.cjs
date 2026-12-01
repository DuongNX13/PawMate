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
const prior = JSON.parse(
  fs.readFileSync(
    path.join(output, "day73-teardown-remediation.json"),
    "utf8",
  ),
);
const resultPath = path.join(
  output,
  "day73-teardown-remediation-final.json",
);

const counts = async () => {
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
    prisma.pet.count(),
    prisma.healthRecord.count(),
    prisma.reminder.count(),
    prisma.notification.count(),
    prisma.review.count(),
    prisma.rescueCase.count(),
    prisma.rescueComment.count(),
    prisma.rescueStatusEvent.count(),
    prisma.adoptionRequest.count(),
    prisma.adoptionChatThread.count(),
    prisma.adoptionChatMessage.count(),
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
  if (
    prior.status !== "FAIL" ||
    prior.deletedPets !== 3 ||
    prior.drift.length !== 1 ||
    prior.drift[0].table !== "notifications"
  ) {
    throw new Error("Prior remediation is not the expected notification-only drift.");
  }
  const createdAtFloor = new Date(runtime.startedAt);
  const candidates = await prisma.notification.findMany({
    where: {
      createdAt: { gte: createdAtFloor },
      user: { email: "mobile-e2e-owner@pawmate.test" },
      title: { startsWith: "Day6 due notification " },
      body: "Integration test due reminder",
      petId: null,
    },
    select: {
      id: true,
      title: true,
      body: true,
      createdAt: true,
      user: { select: { email: true } },
    },
  });
  if (candidates.length !== 1) {
    throw new Error(
      `Expected one scoped notification, found ${candidates.length}.`,
    );
  }
  const deletion = await prisma.notification.deleteMany({
    where: { id: { in: candidates.map((candidate) => candidate.id) } },
  });
  const after = await counts();
  const baseline = runtime.fixtures.databaseBaseline;
  const drift = Object.entries(baseline)
    .filter(([key, value]) => Number(after[key]) !== Number(value))
    .map(([key, value]) => ({
      table: key,
      before: Number(value),
      after: Number(after[key]),
    }));
  const status = deletion.count === 1 && drift.length === 0 ? "PASS" : "FAIL";
  const result = {
    schemaVersion: 1,
    day: 73,
    status,
    remediatedAt: new Date().toISOString(),
    firstTeardownFailure: "output-evidence/day73/day73-teardown.json",
    priorRemediation:
      "output-evidence/day73/day73-teardown-remediation.json",
    scope: {
      createdAtFloor: createdAtFloor.toISOString(),
      testAccount: "mobile-e2e-owner@pawmate.test",
      titlePrefix: "Day6 due notification ",
      body: "Integration test due reminder",
      petId: null,
    },
    candidates: candidates.map((candidate) => ({
      id: candidate.id,
      title: candidate.title,
      body: candidate.body,
      email: candidate.user.email,
      createdAt: candidate.createdAt.toISOString(),
    })),
    deletedNotifications: deletion.count,
    baseline,
    after,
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
