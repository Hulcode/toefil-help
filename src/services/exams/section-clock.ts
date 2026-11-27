export function getSectionStartedAtForResume(
  durationSec: number,
  remainingMs: number,
  nowMs = Date.now(),
) {
  const durationMs = durationSec * 1000;
  if (
    !Number.isInteger(durationSec) ||
    durationSec <= 0 ||
    !Number.isFinite(remainingMs) ||
    remainingMs < 0 ||
    remainingMs > durationMs ||
    !Number.isFinite(nowMs)
  ) {
    throw new RangeError("Invalid section timer state.");
  }

  return new Date(nowMs - (durationMs - remainingMs)).toISOString();
}
