import { prisma } from "@/lib/prisma";

export type TypicalPath = {
  toTitle: string;
  medianMonths: number;
  count: number;
};

const MIN_TRANSITIONS_FOR_PATH = 2;
const NORMALIZE_RE = /\s+/g;

function normalizeTitle(t: string): string {
  return t.trim().toLowerCase().replace(NORMALIZE_RE, " ").trim();
}

/**
 * Build career path transitions from Experience + currentTitle.
 * Returns typical next moves from each title: (fromTitle, toTitle) -> months[].
 */
export async function getCareerPathStats(): Promise<
  Map<string, Map<string, { months: number[] }>>
> {
  const experiences = await prisma.experience.findMany({
    select: {
      candidateId: true,
      position: true,
      startDate: true,
      endDate: true,
      isCurrent: true,
      displayOrder: true,
    },
    orderBy: [{ candidateId: "asc" }, { startDate: "asc" }, { displayOrder: "asc" }],
  });

  const candidateIds = [...new Set(experiences.map((e) => e.candidateId))];
  const profiles = await prisma.candidateProfile.findMany({
    where: { id: { in: candidateIds } },
    select: { id: true, currentTitle: true },
  });
  const currentTitleByCandidate = new Map(profiles.map((p) => [p.id, p.currentTitle]));

  const now = new Date();
  const transitions: Array<{ from: string; to: string; months: number }> = [];

  // Group by candidate
  const byCandidate = new Map<string, typeof experiences>();
  for (const exp of experiences) {
    const list = byCandidate.get(exp.candidateId) ?? [];
    list.push(exp);
    byCandidate.set(exp.candidateId, list);
  }

  for (const [, exps] of byCandidate) {
    const sorted = [...exps].sort(
      (a, b) =>
        a.startDate.getTime() - b.startDate.getTime() ||
        a.displayOrder - b.displayOrder
    );
    for (let i = 0; i < sorted.length; i++) {
      const curr = sorted[i]!;
      const prev = i > 0 ? sorted[i - 1]! : null;
      const currPosition = curr.position?.trim();
      if (!currPosition) continue;

      if (prev) {
        const prevEnd = prev.endDate ?? (prev.isCurrent ? now : null);
        if (prevEnd) {
          const months = Math.round(
            (curr.startDate.getTime() - prevEnd.getTime()) /
              (30.44 * 24 * 60 * 60 * 1000)
          );
          if (months >= 0 && months <= 360) {
            transitions.push({
              from: prev.position.trim(),
              to: currPosition,
              months,
            });
          }
        }
      }

      // Last experience -> currentTitle
      if (i === sorted.length - 1) {
        const currentTitle = currentTitleByCandidate.get(curr.candidateId);
        if (
          currentTitle &&
          currentTitle.trim() &&
          normalizeTitle(curr.position.trim()) !== normalizeTitle(currentTitle.trim())
        ) {
          const end = curr.endDate ?? (curr.isCurrent ? now : null) ?? now;
          const months = Math.round(
            (now.getTime() - end.getTime()) / (30.44 * 24 * 60 * 60 * 1000)
          );
          if (months >= 0 && months <= 360) {
            transitions.push({
              from: curr.position.trim(),
              to: currentTitle.trim(),
              months,
            });
          }
        }
      }
    }
  }

  const byFromTo = new Map<string, Map<string, { months: number[] }>>();
  for (const { from, to, months } of transitions) {
    const fromKey = normalizeTitle(from);
    const toKey = to;
    if (!fromKey || !toKey) continue;
    let inner = byFromTo.get(fromKey);
    if (!inner) {
      inner = new Map();
      byFromTo.set(fromKey, inner);
    }
    const cur = inner.get(toKey);
    if (!cur) inner.set(toKey, { months: [months] });
    else cur.months.push(months);
  }

  return byFromTo;
}

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1]! + sorted[mid]!) / 2)
    : sorted[mid]!;
}

/**
 * Returns typical next moves from a given title (e.g. candidate's current title).
 * Uses trajectory data from Experience + currentTitle across all profiles.
 */
export async function getTypicalPathsFromTitle(
  fromTitle: string | null,
  limit = 8
): Promise<TypicalPath[]> {
  if (!fromTitle || !fromTitle.trim()) return [];
  const stats = await getCareerPathStats();
  const fromKey = normalizeTitle(fromTitle);
  const inner = stats.get(fromKey);
  if (!inner) return [];

  const list: TypicalPath[] = [];
  for (const [toTitle, { months }] of inner.entries()) {
    if (months.length < MIN_TRANSITIONS_FOR_PATH) continue;
    list.push({
      toTitle,
      medianMonths: median(months),
      count: months.length,
    });
  }
  list.sort((a, b) => b.count - a.count);
  return list.slice(0, limit);
}

/**
 * Returns the typical path between two titles (for "Reconversion" mode).
 * Returns null if we don't have enough data for this transition.
 */
export async function getPathBetween(
  fromTitle: string | null,
  toTitle: string | null
): Promise<{ fromTitle: string; toTitle: string; medianMonths: number; count: number } | null> {
  if (!fromTitle?.trim() || !toTitle?.trim()) return null;
  const stats = await getCareerPathStats();
  const fromKey = normalizeTitle(fromTitle);
  const inner = stats.get(fromKey);
  if (!inner) return null;

  const toKeyNorm = normalizeTitle(toTitle);
  for (const [toKey, { months }] of inner.entries()) {
    if (normalizeTitle(toKey) !== toKeyNorm) continue;
    if (months.length < MIN_TRANSITIONS_FOR_PATH) return null;
    return {
      fromTitle: fromTitle.trim(),
      toTitle: toKey,
      medianMonths: median(months),
      count: months.length,
    };
  }
  return null;
}
