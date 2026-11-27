import "dotenv/config";
import { Pool } from "pg";
import { getE2eDatabaseUrl } from "./database-url";

export default async function globalTeardown() {
  const baseUrl = new URL(getE2eDatabaseUrl());
  baseUrl.searchParams.delete("schema");
  const pool = new Pool({ connectionString: baseUrl.toString(), connectionTimeoutMillis: 10_000 });

  try {
    await pool.query('DELETE FROM "toafl_e2e"."users" WHERE "id" = $1', ["e2e-student"]);
    await pool.query('DELETE FROM "toafl_e2e"."users" WHERE "id" = $1', ["e2e-admin"]);
    await pool.query('DELETE FROM "toafl_e2e"."questions" WHERE "id" = $1', ["e2e-writing-question"]);
  } finally {
    await pool.end();
  }
}
