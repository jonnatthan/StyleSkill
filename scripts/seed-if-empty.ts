import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const resolvedUrl =
  process.env.DIRECT_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;

async function main() {
  const prisma = new PrismaClient(
    resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : undefined
  );

  try {
    const count = await prisma.business.count();
    if (count > 0) {
      console.log(`Base de datos ya inicializada (${count} salones). Seed omitido.`);
      return;
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log("Base de datos vacía: ejecutando carga inicial (seed)...");
  execSync("npx tsx prisma/seed.ts", {
    stdio: "inherit",
    env: {
      ...process.env,
      ...(resolvedUrl ? { DATABASE_URL: resolvedUrl } : {}),
    },
  });
}

main().catch((err) => {
  console.error("Error verificando/ejecutando seed inicial:", err);
  process.exit(1);
});
