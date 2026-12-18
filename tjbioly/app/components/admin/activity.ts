export function formatTime(ms: number) {
  if (!ms) return "—";
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

export function flagged(attempt: { violationCount: number; awayMs: number; copyCount: number; pasteCount: number }) {
  return attempt.violationCount >= 2 || attempt.awayMs >= 30000 || attempt.copyCount > 0 || attempt.pasteCount > 0;
}

