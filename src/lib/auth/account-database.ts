export const databaseUnavailableMessage = "The account database is temporarily unavailable. Please try again shortly.";
const transientDatabaseErrorCodes = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "P1001",
  "P1002",
  "P2024",
]);

export class AccountDatabaseUnavailableError extends Error {
  constructor(message = databaseUnavailableMessage) {
    super(message);
    this.name = "AccountDatabaseUnavailableError";
  }
}

function getErrorDetails(error: unknown) {
  const pending: unknown[] = [error];
  const visited = new Set<object>();
  const codes = new Set<string>();
  const messages: string[] = [];

  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== "object" || visited.has(current)) continue;
    visited.add(current);

    if ("code" in current && typeof current.code === "string") codes.add(current.code);
    if ("message" in current && typeof current.message === "string") messages.push(current.message);
    if ("cause" in current) pending.push(current.cause);
    if ("errors" in current && Array.isArray(current.errors)) pending.push(...current.errors);
  }

  return { codes, messages };
}

export function isTransientDatabaseError(error: unknown) {
  const { codes, messages } = getErrorDetails(error);
  return [...codes].some((code) => transientDatabaseErrorCodes.has(code)) ||
    messages.some((message) => /timed?\s*out|connection (?:refused|reset|closed)/i.test(message));
}

export function isDatabaseTimeout(error: unknown) {
  const { codes, messages } = getErrorDetails(error);
  return [...codes].some((code) => ["ETIMEDOUT", "P1002", "P2024"].includes(code)) ||
    messages.some((message) => /timed?\s*out|ETIMEDOUT/i.test(message));
}

export function logAccountDatabaseFailure(error: unknown) {
  const { codes } = getErrorDetails(error);
  console.error("Account database query failed", {
    errorName: error instanceof Error ? error.name : "UnknownError",
    errorCodes: [...codes],
  });
}

export async function readAccountDatabase<T>(query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (firstError) {
    if (!isTransientDatabaseError(firstError)) {
      logAccountDatabaseFailure(firstError);
      throw new AccountDatabaseUnavailableError();
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      return await query();
    } catch (retryError) {
      logAccountDatabaseFailure(retryError);
      const message = isDatabaseTimeout(firstError) || isDatabaseTimeout(retryError)
        ? "The account database did not respond. Please try again shortly."
        : databaseUnavailableMessage;
      throw new AccountDatabaseUnavailableError(message);
    }
  }
}
