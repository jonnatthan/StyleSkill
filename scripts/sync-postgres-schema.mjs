import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourcePath = path.join(root, "prisma", "schema.prisma");
const targetPath = path.join(root, "prisma", "schema.postgres.prisma");

const source = fs.readFileSync(sourcePath, "utf8");
if (!source.includes('provider = "sqlite"')) {
  throw new Error('No se encontró provider = "sqlite" en prisma/schema.prisma');
}

const header = `// ARCHIVO GENERADO AUTOMATICAMENTE PARA VERCEL + POSTGRESQL\n// Ejecutar: npm run prisma:sync-postgres\n\n`;
const postgresSchema = header + source.replace('provider = "sqlite"', 'provider = "postgresql"');

fs.writeFileSync(targetPath, postgresSchema, "utf8");
console.log("Esquema PostgreSQL sincronizado en prisma/schema.postgres.prisma");
