// Productivity math. Merged pull requests are the primary signal; ACUs-per-merged-PR
// is the derived efficiency indicator. Inputs are preserved by the caller so the
// figure is always reproducible. Returns null (rendered as N/A) when undefined.

export function acuPerMergedPr(acuTotal: number, mergedPrCount: number): number | null {
  if (mergedPrCount <= 0) return null;
  return acuTotal / mergedPrCount;
}

export function avgAcuPerSession(acuTotal: number, sessionCount: number): number | null {
  if (sessionCount <= 0) return null;
  return acuTotal / sessionCount;
}
