export function getE2eDatabaseUrl() {
  const source = process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!source) throw new Error("Set DATABASE_URL or E2E_DATABASE_URL to run browser tests.");

  const url = new URL(source);
  url.searchParams.set("schema", "toafl_e2e");
  return url.toString();
}
