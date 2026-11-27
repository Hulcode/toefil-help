export function getPracticeSetKey(questionIds: string[]): string {
  if (!questionIds.length || questionIds.some((id) => !id)) {
    throw new Error("A practice set needs question IDs.");
  }
  return [...questionIds].sort().join(":");
}
