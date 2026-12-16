import { execSync } from "node:child_process";

const dbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";
const directUrl =
  process.env.DIRECT_URL || process.env.POSTGRES_URL_NON_POOLING || dbUrl;

if (!dbUrl.startsWith("postgres://") && !dbUrl.startsWith("postgresql://")) {
  console.error(
    [
      "",
      "ERROR DE DESPLIEGUE EN VERCEL:",
      "No se detectó DATABASE_URL / POSTGRES_PRISMA_URL apuntando a PostgreSQL.",
      "Conecta tu base de datos 'supabase-cinereous-bridge' en Vercel -> Storage -> Connect Store",
      "o configura DATABASE_URL en Settings -> Environment Variables y vuelve a desplegar.",
      "",
    ].join("\n")
  );
  process.exit(1);
}

function run(cmd, envOverrides = {}) {
  console.log(`> ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    env: { ...process.env, ...envOverrides },
  });
}

run("npx prisma generate --schema=prisma/schema.postgres.prisma");
run("npx prisma db push --schema=prisma/schema.postgres.prisma --skip-generate", {
  DATABASE_URL: directUrl,
});
run("npx tsx scripts/seed-if-empty.ts", {
  DATABASE_URL: directUrl,
});
run("npx next build", {
  DATABASE_URL: dbUrl,
});
