import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountDatabaseUnavailableError, readAccountDatabase } from "./account-database";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("account database reads", () => {
  it("retries a transient failure once", async () => {
    vi.useFakeTimers();
    const query = vi.fn()
      .mockRejectedValueOnce({ code: "ETIMEDOUT" })
      .mockResolvedValue("account");

    const result = readAccountDatabase(query);
    await vi.runAllTimersAsync();

    await expect(result).resolves.toBe("account");
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("returns a clear timeout error after the retry fails", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const query = vi.fn()
      .mockRejectedValueOnce({ cause: { code: "ETIMEDOUT" } })
      .mockRejectedValueOnce(new Error("connection timeout"));

    const result = readAccountDatabase(query);
    const rejection = expect(result).rejects.toMatchObject({
      name: "AccountDatabaseUnavailableError",
      message: "The account database did not respond. Please try again shortly.",
    });
    await vi.runAllTimersAsync();

    await rejection;
    expect(query).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-transient database errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const query = vi.fn().mockRejectedValue({ code: "P2002" });

    await expect(readAccountDatabase(query)).rejects.toBeInstanceOf(AccountDatabaseUnavailableError);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
