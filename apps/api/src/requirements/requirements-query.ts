import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import {
  Prisma,
  type Requirement,
  type RequirementPriority,
} from '../database/generated/client.js';
import type { RequirementListQuery } from './requirements.dto';

export const toDatabasePriority = {
  LOW: 'BAIXA',
  MEDIUM: 'MEDIA',
  HIGH: 'ALTA',
  CRITICAL: 'CRITICA',
} as const;
export const toPublicPriority = {
  BAIXA: 'LOW',
  MEDIA: 'MEDIUM',
  ALTA: 'HIGH',
  CRITICA: 'CRITICAL',
} as const satisfies Record<RequirementPriority, string>;

const cursorParts = z.tuple([z.string(), z.uuid()]);

export function pageScope(parts: readonly unknown[]): string {
  return createHash('sha256').update(JSON.stringify(parts)).digest('base64url');
}

export function encodeCursor(scope: string, id: string): string {
  return Buffer.from(JSON.stringify([scope, id])).toString('base64url');
}

export function decodeCursor(
  scope: string,
  cursor?: string,
): string | undefined {
  if (!cursor) return undefined;
  try {
    const parsed = cursorParts.parse(
      JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')),
    );
    if (parsed[0] === scope && encodeCursor(scope, parsed[1]) === cursor)
      return parsed[1];
  } catch {
    // Reject malformed and out-of-scope cursors with the same error.
  }
  throw new UnprocessableEntityException();
}

export function requirementPage<Row extends { id: string }, Item>(
  rows: Row[],
  limit: number,
  scope: string,
  project: (row: Row) => Item,
) {
  const last = rows[limit - 1];
  return {
    items: rows.slice(0, limit).map(project),
    nextCursor:
      rows.length > limit && last ? encodeCursor(scope, last.id) : null,
  };
}

export function requirementCode(projectCode: string, serial: bigint): string {
  return projectCode + '-REQ-' + serial.toString().padStart(4, '0');
}

function requestedSerial(
  projectCode: string,
  query: string,
): bigint | undefined {
  const prefix = projectCode.toUpperCase() + '-REQ-';
  if (!query.toUpperCase().startsWith(prefix)) return undefined;
  const digits = query.slice(prefix.length);
  if (!/^[0-9]{1,19}$/.test(digits)) return undefined;
  const value = BigInt(digits);
  return value > 0n && value <= 9_223_372_036_854_775_807n ? value : undefined;
}

export function requirementFilters(
  projectId: string,
  projectCode: string,
  query: RequirementListQuery,
): Prisma.RequirementWhereInput {
  const serial = query.s ? requestedSerial(projectCode, query.s) : undefined;
  return {
    projectId,
    ...(query.priority ? { priority: toDatabasePriority[query.priority] } : {}),
    ...(query.moduleId
      ? { moduleId: query.moduleId }
      : query.module
        ? { moduleId: null }
        : {}),
    ...(query.s
      ? {
          OR: [
            { title: { contains: query.s, mode: 'insensitive' } },
            ...(serial === undefined ? [] : [{ serial }]),
          ],
        }
      : {}),
  };
}

export function projectRequirement(row: Requirement, projectCode: string) {
  return {
    id: row.id,
    projectId: row.projectId,
    moduleId: row.moduleId,
    code: requirementCode(projectCode, row.serial),
    title: row.title,
    description: row.description,
    priority: toPublicPriority[row.priority],
    state: row.archivedAt ? ('ARCHIVED' as const) : ('ACTIVE' as const),
    revision: String(row.revision),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function assertRevision(current: number, expected: string): void {
  if (String(current) !== expected) throw new ConflictException();
}

export function rethrowRequirementError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002' || error.code === 'P2034')
      throw new ConflictException();
    if (error.code === 'P2025') throw new NotFoundException();
  }
  throw error;
}
