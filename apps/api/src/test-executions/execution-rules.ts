import { UnprocessableEntityException } from '@nestjs/common';
import type { ExecutionResult } from '../database/generated/client.js';

const precedence = ['FAILED', 'BLOCKED', 'PENDING', 'APPROVED'] as const;

export function calculateOutcome(
  results: readonly ExecutionResult[],
): ExecutionResult {
  return precedence.find((result) => results.includes(result)) ?? 'PENDING';
}

export function checkFinish(
  results: readonly ExecutionResult[],
  calculated: ExecutionResult,
  final: ExecutionResult,
  reason?: string,
) {
  const incomplete = results.includes('PENDING') || !results.length;
  if ((calculated !== final || incomplete) && !reason)
    throw new UnprocessableEntityException();
}

export function deadline(lastActivityAt: Date, idleMinutes: number | null) {
  return idleMinutes === null
    ? null
    : new Date(lastActivityAt.getTime() + idleMinutes * 60_000);
}

export function elapsedMilliseconds(
  intervals: readonly { startedAt: Date; endedAt: Date | null }[],
  now: Date,
  idleDeadline: Date | null,
) {
  const openUntil = idleDeadline && idleDeadline < now ? idleDeadline : now;
  return intervals.reduce(
    (total, interval) =>
      total +
      Math.max(
        0,
        (interval.endedAt ?? openUntil).getTime() -
          interval.startedAt.getTime(),
      ),
    0,
  );
}

export function percentage(numerator: number, denominator: number) {
  return denominator === 0 ? null : (100 * numerator) / denominator;
}

export function validatedPercentage(
  requirementIds: readonly string[],
  eligibleResults: ReadonlyMap<string, readonly ExecutionResult[]>,
) {
  const validated = requirementIds.filter((id) => {
    const results = eligibleResults.get(id);
    return results?.length && results.every((result) => result === 'APPROVED');
  }).length;
  return percentage(validated, requirementIds.length);
}
