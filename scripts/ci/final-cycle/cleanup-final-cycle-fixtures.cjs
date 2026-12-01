const fs = require("node:fs");
const path = require("node:path");

process.env.DATABASE_URL ??=
  "postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public";
const root = path.resolve(__dirname, "../../..");
const { PrismaClient } = require(
  path.join(root, "backend", "node_modules", "@prisma", "client"),
);
const day = Number(process.argv[2]);
if (!Number.isInteger(day) || day < 74 || day > 78) {
  throw new Error("Day must be 74..78.");
}
const prisma = new PrismaClient();
const output = path.join(root, "output-evidence", `day${day}`);
const runtime = JSON.parse(
  fs.readFileSync(path.join(output, `day${day}-runtime.json`), "utf8"),
);
const baseline = runtime.fixtures.databaseBaseline;
const createdAtFloor = new Date(runtime.startedAt);
const testEmails = [
  "mobile-e2e-owner@pawmate.test",
  "qa.owner.01@pawmate.test",
];
const namePrefixes = [
  "Day21 Gate ",
  "Day6 Pet ",
  "Bap E2E ",
  `Day${day} Adoption Fixture`,
];

const getCounts = async () => {
  const models = [
    ["pets", prisma.pet],
    ["health_records", prisma.healthRecord],
    ["reminders", prisma.reminder],
    ["notifications", prisma.notification],
    ["reviews", prisma.review],
    ["rescue_cases", prisma.rescueCase],
    ["rescue_comments", prisma.rescueComment],
    ["rescue_status_events", prisma.rescueStatusEvent],
    ["adoption_requests", prisma.adoptionRequest],
    ["adoption_chat_threads", prisma.adoptionChatThread],
    ["adoption_chat_messages", prisma.adoptionChatMessage],
  ];
  const values = await Promise.all(models.map(([, model]) => model.count()));
  return Object.fromEntries(models.map(([name], index) => [name, values[index]]));
};

async function main() {
  const pets = await prisma.pet.findMany({
    where: {
      createdAt: { gte: createdAtFloor },
      user: { email: { in: testEmails } },
      OR: namePrefixes.map((prefix) => ({ name: { startsWith: prefix } })),
    },
    select: { id: true, name: true, user: { select: { email: true } } },
  });
  const petDeletion = await prisma.pet.deleteMany({
    where: { id: { in: pets.map((pet) => pet.id) } },
  });
  const notifications = await prisma.notification.findMany({
    where: {
      createdAt: { gte: createdAtFloor },
      user: { email: { in: testEmails } },
      title: { startsWith: "Day6 due notification " },
      body: "Integration test due reminder",
      petId: null,
    },
    select: { id: true, title: true, user: { select: { email: true } } },
  });
  const notificationDeletion = await prisma.notification.deleteMany({
    where: { id: { in: notifications.map((item) => item.id) } },
  });
  const after = await getCounts();
  const drift = Object.entries(baseline)
    .filter(([key, value]) => Number(after[key]) !== Number(value))
    .map(([key, value]) => ({
      table: key,
      before: Number(value),
      after: Number(after[key]),
    }));
  const status = drift.length === 0 ? "PASS" : "FAIL";
  const result = {
    schemaVersion: 1,
    day,
    status,
    cleanedAt: new Date().toISOString(),
    scope: {
      createdAtFloor: createdAtFloor.toISOString(),
      testAccounts: testEmails,
      allowedNamePrefixes: namePrefixes,
    },
    deletedPets: petDeletion.count,
    deletedNotifications: notificationDeletion.count,
    pets: pets.map((pet) => ({
      id: pet.id,
      name: pet.name,
      email: pet.user.email,
    })),
    notifications: notifications.map((item) => ({
      id: item.id,
      title: item.title,
      email: item.user.email,
    })),
    baseline,
    after,
    drift,
    productionDataTouched: false,
  };
  fs.writeFileSync(
    path.join(output, `day${day}-fixture-cleanup.json`),
    `${JSON.stringify(result, null, 2)}\n`,
  );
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
