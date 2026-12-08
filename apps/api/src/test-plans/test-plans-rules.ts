import { ConflictException, NotFoundException } from '@nestjs/common';
import type { TestPlanState } from '../database/generated/client.js';

export const maxSuiteDepth = 10;

type SuiteNode = {
  id: string;
  parentId: string | null;
  archivedAt: Date | null;
};

export function assertSuitePlacement(
  tree: readonly SuiteNode[],
  parentId: string | null,
  suiteId?: string,
): void {
  const nodes = new Map(tree.map((node) => [node.id, node]));
  let parent = parentId;
  let depth = 1;
  while (parent !== null) {
    if (parent === suiteId || depth === maxSuiteDepth)
      throw new ConflictException();
    const node = nodes.get(parent);
    if (!node) throw new NotFoundException();
    if (node.archivedAt) throw new ConflictException();
    parent = node.parentId;
    depth++;
  }

  if (!suiteId) return;
  const branches = new Map<string, string[]>();
  for (const node of tree) {
    if (!node.parentId) continue;
    const children = branches.get(node.parentId) ?? [];
    children.push(node.id);
    branches.set(node.parentId, children);
  }
  const pending = [{ id: suiteId, depth }];
  while (pending.length) {
    const node = pending.pop()!;
    if (node.depth > maxSuiteDepth) throw new ConflictException();
    for (const child of branches.get(node.id) ?? []) {
      pending.push({ id: child, depth: node.depth + 1 });
    }
  }
}

const planTransitions: Record<TestPlanState, readonly TestPlanState[]> = {
  DRAFT: ['IN_PROGRESS', 'ARCHIVED'],
  IN_PROGRESS: ['COMPLETED', 'ARCHIVED'],
  COMPLETED: ['IN_PROGRESS', 'ARCHIVED'],
  ARCHIVED: [],
};

export function assertPlanTransition(
  before: TestPlanState,
  after: TestPlanState,
  reason?: string,
) {
  if (
    !planTransitions[before].includes(after) ||
    (before === 'COMPLETED' && after === 'IN_PROGRESS' && !reason?.trim())
  ) {
    throw new ConflictException();
  }
}
