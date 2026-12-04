import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request } from 'express';
import { databaseClock } from '../auth/identity-audit';
import type {
  Prisma,
  Requirement,
  RequirementBusinessRule,
} from '../database/generated/client.js';
import { ProjectAuthorizationService } from '../projects/project-authorization.service.js';
import type {
  CreateRequirementItemInput,
  ItemRevisionInput,
  ReorderRequirementItemInput,
  RequirementItemsQuery,
  UpdateRequirementItemInput,
} from './requirements.dto';
import {
  assertRevision,
  decodeCursor,
  pageScope,
  requirementPage,
  rethrowRequirementError,
} from './requirements-query';
import {
  recordRequirementChange,
  requireScopedRequirement,
} from './requirements.service';

export type ItemKind = 'rule' | 'criterion';

type Item = RequirementBusinessRule;
type ItemWhere = {
  id?: string;
  requirementId: string;
  archivedAt?: null | { not: null };
  position?: { gt: number; lte: number } | { gte: number; lt: number };
};
type ItemOrder = Array<{ position: 'asc' | 'desc' } | { id: 'asc' | 'desc' }>;
type ItemCreate = Pick<
  Item,
  | 'requirementId'
  | 'createdById'
  | 'itemNumber'
  | 'title'
  | 'description'
  | 'position'
>;
type ItemUpdate = Partial<
  Pick<
    Item,
    'title' | 'description' | 'position' | 'archivedAt' | 'archivedById'
  >
>;
type ItemTable = {
  findFirst(args: {
    where: ItemWhere;
    orderBy?: ItemOrder;
  }): Promise<Item | null>;
  findMany(args: {
    where: ItemWhere;
    orderBy: ItemOrder;
    take: number;
    skip?: number;
    cursor?: { id: string };
  }): Promise<Item[]>;
  create(args: { data: ItemCreate }): Promise<Item>;
  update(args: { where: { id: string }; data: ItemUpdate }): Promise<Item>;
  updateMany(args: {
    where: ItemWhere;
    data: { position: { increment: number } };
  }): Promise<{ count: number }>;
};
type ItemContext = {
  tx: Prisma.TransactionClient;
  actorId: string;
  requirement: Requirement;
  table: ItemTable;
};
const itemOrder: ItemOrder = [{ position: 'asc' }, { id: 'asc' }];

function chooseTable(tx: Prisma.TransactionClient, kind: ItemKind): ItemTable {
  return kind === 'rule'
    ? tx.requirementBusinessRule
    : tx.requirementAcceptanceCriterion;
}

function projectItem(item: Item, revision: number) {
  return {
    id: item.id,
    requirementId: item.requirementId,
    itemNumber: item.itemNumber,
    title: item.title,
    description: item.description,
    position: item.position,
    state: item.archivedAt ? ('ARCHIVED' as const) : ('ACTIVE' as const),
    requirementRevision: String(revision),
  };
}

function snapshot(item: Item): Prisma.InputJsonObject {
  return {
    itemNumber: item.itemNumber,
    title: item.title,
    description: item.description,
    position: item.position,
    state: item.archivedAt ? 'ARCHIVED' : 'ACTIVE',
  };
}

async function requireItem(
  table: ItemTable,
  requirementId: string,
  id: string,
) {
  const item = await table.findFirst({ where: { requirementId, id } });
  if (!item) throw new NotFoundException();
  return item;
}

async function lastPosition(
  table: ItemTable,
  requirementId: string,
): Promise<number> {
  const last = await table.findFirst({
    where: { requirementId, archivedAt: null },
    orderBy: [{ position: 'desc' }, { id: 'desc' }],
  });
  return last?.position ?? 0;
}

async function bumpRequirement(
  { tx, requirement }: ItemContext,
  counter?: 'lastRuleNumber' | 'lastCriterionNumber',
) {
  return tx.requirement.update({
    where: { id: requirement.id, revision: requirement.revision },
    data: {
      revision: { increment: 1 },
      ...(counter ? { [counter]: { increment: 1 } } : {}),
    },
  });
}

function recordItem(
  { tx, actorId }: ItemContext,
  updated: Requirement,
  kind: ItemKind,
  action: string,
  before: Prisma.InputJsonObject,
  row: Item,
) {
  return recordRequirementChange(
    tx,
    actorId,
    updated,
    kind + '.' + action,
    before,
    snapshot(row),
    {
      id: row.id,
      kind: kind === 'rule' ? 'business-rule' : 'acceptance-criterion',
    },
  );
}

@Injectable()
export class RequirementItemsService {
  constructor(private readonly access: ProjectAuthorizationService) {}

  list(
    request: Request,
    projectId: string,
    requirementId: string,
    kind: ItemKind,
    query: RequirementItemsQuery,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'prj.requirements.read',
      'read',
      async ({ tx }) => {
        const requirement = await requireScopedRequirement(
          tx,
          projectId,
          requirementId,
        );
        const table = chooseTable(tx, kind);
        const scope = pageScope([
          'requirement-items',
          projectId,
          requirementId,
          kind,
          query.state,
        ]);
        const id = decodeCursor(scope, query.cursor);
        const where = {
          requirementId,
          archivedAt: query.state === 'ARCHIVED' ? { not: null } : null,
        };
        if (id && !(await table.findFirst({ where: { ...where, id } }))) {
          throw new UnprocessableEntityException();
        }
        const rows = await table.findMany({
          where,
          orderBy: itemOrder,
          take: query.limit + 1,
          ...(id ? { cursor: { id }, skip: 1 } : {}),
        });
        return requirementPage(rows, query.limit, scope, (row) =>
          projectItem(row, requirement.revision),
        );
      },
    );
  }

  private write<Result>(
    request: Request,
    projectId: string,
    requirementId: string,
    kind: ItemKind,
    expectedRevision: string,
    apply: (context: ItemContext) => Promise<Result>,
  ): Promise<Result> {
    return this.access
      .withProject(
        request,
        projectId,
        'prj.requirements.items.update',
        'write',
        async ({ tx, actorId }) => {
          const requirement = await requireScopedRequirement(
            tx,
            projectId,
            requirementId,
          );
          assertRevision(requirement.revision, expectedRevision);
          if (requirement.archivedAt) throw new ConflictException();
          return apply({
            tx,
            actorId,
            requirement,
            table: chooseTable(tx, kind),
          });
        },
      )
      .catch(rethrowRequirementError);
  }

  create(
    request: Request,
    projectId: string,
    requirementId: string,
    kind: ItemKind,
    input: CreateRequirementItemInput,
  ) {
    return this.write(
      request,
      projectId,
      requirementId,
      kind,
      input.expectedRequirementRevision,
      async (context) => {
        const position = (await lastPosition(context.table, requirementId)) + 1;
        const counter =
          kind === 'rule' ? 'lastRuleNumber' : 'lastCriterionNumber';
        const updated = await bumpRequirement(context, counter);
        const row = await context.table.create({
          data: {
            requirementId,
            createdById: context.actorId,
            itemNumber: updated[counter],
            title: input.title ?? null,
            description: input.description,
            position,
          },
        });
        await recordItem(context, updated, kind, 'created', {}, row);
        return projectItem(row, updated.revision);
      },
    );
  }

  update(
    request: Request,
    projectId: string,
    requirementId: string,
    kind: ItemKind,
    id: string,
    input: UpdateRequirementItemInput,
  ) {
    return this.write(
      request,
      projectId,
      requirementId,
      kind,
      input.expectedRequirementRevision,
      async (context) => {
        const original = await requireItem(context.table, requirementId, id);
        if (original.archivedAt) throw new ConflictException();
        const title = input.title === undefined ? original.title : input.title;
        const description = input.description ?? original.description;
        if (title === original.title && description === original.description) {
          return projectItem(original, context.requirement.revision);
        }
        const updated = await bumpRequirement(context);
        const row = await context.table.update({
          where: { id },
          data: { title, description },
        });
        await recordItem(
          context,
          updated,
          kind,
          'updated',
          snapshot(original),
          row,
        );
        return projectItem(row, updated.revision);
      },
    );
  }

  reorder(
    request: Request,
    projectId: string,
    requirementId: string,
    kind: ItemKind,
    input: ReorderRequirementItemInput,
  ) {
    return this.write(
      request,
      projectId,
      requirementId,
      kind,
      input.expectedRequirementRevision,
      async (context) => {
        const item = await requireItem(
          context.table,
          requirementId,
          input.itemId,
        );
        const before = input.beforeId
          ? await requireItem(context.table, requirementId, input.beforeId)
          : undefined;
        if (item.archivedAt || before?.archivedAt)
          throw new ConflictException();
        const current = item.position;
        const next = before
          ? before.position - (current < before.position ? 1 : 0)
          : await lastPosition(context.table, requirementId);
        if (next === current) {
          return {
            requirementRevision: String(context.requirement.revision),
            position: current,
          };
        }
        const updated = await bumpRequirement(context);
        const movesForward = current < next;
        await context.table.updateMany({
          where: {
            requirementId,
            archivedAt: null,
            position: movesForward
              ? { gt: current, lte: next }
              : { gte: next, lt: current },
          },
          data: { position: { increment: movesForward ? -1 : 1 } },
        });
        const row = await context.table.update({
          where: { id: item.id },
          data: { position: next },
        });
        await recordItem(
          context,
          updated,
          kind,
          'reordered',
          snapshot(item),
          row,
        );
        return {
          requirementRevision: String(updated.revision),
          position: row.position,
        };
      },
    );
  }

  changeState(
    request: Request,
    projectId: string,
    requirementId: string,
    kind: ItemKind,
    id: string,
    input: ItemRevisionInput,
    archive: boolean,
  ) {
    return this.write(
      request,
      projectId,
      requirementId,
      kind,
      input.expectedRequirementRevision,
      async (context) => {
        const original = await requireItem(context.table, requirementId, id);
        if (Boolean(original.archivedAt) === archive)
          return projectItem(original, context.requirement.revision);
        const updated = await bumpRequirement(context);
        const row = await context.table.update({
          where: { id },
          data: archive
            ? {
                archivedAt: await databaseClock(context.tx),
                archivedById: context.actorId,
              }
            : {
                archivedAt: null,
                archivedById: null,
                position:
                  (await lastPosition(context.table, requirementId)) + 1,
              },
        });
        await recordItem(
          context,
          updated,
          kind,
          archive ? 'archived' : 'reactivated',
          snapshot(original),
          row,
        );
        return projectItem(row, updated.revision);
      },
    );
  }
}
