import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma stops reading .env by itself once this file exists.
if (existsSync(".env")) process.loadEnvFile(".env");

// Database updates must skip Neon's connection pooler: through it, the migration lock can stay
// held after the command ends, and later deploys time out (P1002). The app itself still uses the pooler.
const url = process.env.DATABASE_URL?.replace("-pooler.", ".");

export default defineConfig(url ? { engine: "classic", datasource: { url } } : {});
