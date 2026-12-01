const fs = require("node:fs");
const path = require("node:path");

process.env.DATABASE_URL ??=
  "postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public";
const root = path.resolve(__dirname, "../../..");
const { PrismaClient } = require(
  path.join(root, "backend", "node_modules", "@prisma", "client"),
);
const day = Number(process.argv[2]);
const action = process.argv[3];
if (!Number.isInteger(day) || day < 74 || day > 78) {
  throw new Error("Day must be 74..78.");
}
const prisma = new PrismaClient();
const output = path.join(root, "output-evidence", `day${day}`);
const marker = `Day${day} Adoption Fixture`;
const email = "qa.owner.01@pawmate.test";

async function main() {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) throw new Error(`Synthetic user is missing: ${email}`);
  if (action === "seed") {
    await prisma.pet.deleteMany({ where: { userId: user.id, name: marker } });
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
      day,
      status: "PASS",
      action,
      createdAt: new Date().toISOString(),
      fixture: pet,
      containsTestDataOnly: true,
      passwordStored: false,
      tokenStored: false,
    };
    fs.mkdirSync(output, { recursive: true });
    fs.writeFileSync(
      path.join(output, `day${day}-adoption-pet-fixture.json`),
      `${JSON.stringify(result, null, 2)}\n`,
    );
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
      day,
      status: remaining === 0 ? "PASS" : "FAIL",
      action,
      cleanedAt: new Date().toISOString(),
      deleted: deletion.count,
      remaining,
      reusableQaUserPreserved: true,
    };
    fs.writeFileSync(
      path.join(output, `day${day}-adoption-pet-fixture-cleanup.json`),
      `${JSON.stringify(result, null, 2)}\n`,
    );
    console.log(JSON.stringify(result));
    if (remaining !== 0) process.exitCode = 1;
    return;
  }
  throw new Error(
    "Usage: node manage-final-adoption-pet-fixture.cjs <74..78> seed|cleanup",
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
