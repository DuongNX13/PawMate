const fs = require("node:fs");
const path = require("node:path");

process.env.DATABASE_URL ??=
  "postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public";
const root = path.resolve(__dirname, "../../..");
const { PrismaClient } = require(
  path.join(root, "backend", "node_modules", "@prisma", "client"),
);
const output = path.join(root, "output-evidence", "day73");
const fixturePath = path.join(output, "day73-adoption-pet-fixture.json");
const cleanupPath = path.join(
  output,
  "day73-adoption-pet-fixture-cleanup.json",
);
const email = "qa.owner.01@pawmate.test";
const marker = "Day73 Adoption Fixture";
const action = process.argv[2];
const prisma = new PrismaClient();

const writeJson = (target, value) => {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`);
};

async function main() {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) throw new Error(`Synthetic user is missing: ${email}`);
  if (action === "seed") {
    await prisma.pet.deleteMany({
      where: { userId: user.id, name: marker },
    });
    const pet = await prisma.pet.create({
      data: {
        userId: user.id,
        name: marker,
        species: "dog",
        breed: "Golden Retriever",
        color: "Vang kem",
        gender: "unknown",
        healthStatus: "healthy",
        isNeutered: false,
      },
      select: { id: true, userId: true, name: true },
    });
    const result = {
      schemaVersion: 1,
      day: 73,
      status: "PASS",
      action,
      createdAt: new Date().toISOString(),
      fixture: pet,
      containsTestDataOnly: true,
      passwordStored: false,
      tokenStored: false,
    };
    writeJson(fixturePath, result);
    console.log(JSON.stringify(result));
    return;
  }
  if (action === "cleanup") {
    const deletion = await prisma.pet.deleteMany({
      where: { userId: user.id, name: marker },
    });
    const remaining = await prisma.pet.count({
      where: { userId: user.id, name: marker },
    });
    const result = {
      schemaVersion: 1,
      day: 73,
      status: remaining === 0 ? "PASS" : "FAIL",
      action,
      cleanedAt: new Date().toISOString(),
      deleted: deletion.count,
      remaining,
      reusableQaUserPreserved: true,
    };
    writeJson(cleanupPath, result);
    console.log(JSON.stringify(result));
    if (remaining !== 0) process.exitCode = 1;
    return;
  }
  throw new Error("Usage: node manage-day73-adoption-pet-fixture.cjs seed|cleanup");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
