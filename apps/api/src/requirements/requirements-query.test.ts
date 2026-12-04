import { describe, expect, it } from 'vitest';
import {
  CreateRequirementInput,
  RequirementListQuery,
  UpdateRequirementInput,
} from './requirements.dto';
import {
  assertRevision,
  decodeCursor,
  encodeCursor,
  pageScope,
  requirementCode,
  requirementFilters,
  requirementPage,
  toDatabasePriority,
} from './requirements-query';

const projectId = '10000000-0000-4000-8000-000000000001';
const otherId = '10000000-0000-4000-8000-000000000002';
const requirementId = '20000000-0000-4000-8000-000000000001';
const followingId = '20000000-0000-4000-8000-000000000002';

describe('requirements contract', () => {
  it('provides the approved default only when priority is omitted at creation', () => {
    const item = CreateRequirementInput.schema.parse({
      title: 'Título',
      description: 'Conteúdo',
    });
    expect(item.priority).toBe('MEDIUM');
    expect(toDatabasePriority[item.priority]).toBe('MEDIA');
    for (const invalid of [null, 'NORMAL', 'MEDIA', 0]) {
      expect(
        CreateRequirementInput.schema.safeParse({
          title: 'Título',
          description: 'Conteúdo',
          priority: invalid,
        }).success,
      ).toBe(false);
    }
  });

  it('preserves priority for an edit that only clears its optional module', () => {
    const patch = UpdateRequirementInput.schema.parse({
      moduleId: null,
      expectedRevision: '4',
    });
    expect(patch.priority).toBeUndefined();
    expect(patch.moduleId).toBeNull();
    expect(
      UpdateRequirementInput.schema.safeParse({ expectedRevision: '4' })
        .success,
    ).toBe(false);
    expect(() => assertRevision(5, '4')).toThrow();
  });

  it('makes no-module filtering exclusive and scopes code search to the authorized project', () => {
    expect(
      RequirementListQuery.schema.safeParse({
        module: 'NONE',
        moduleId: otherId,
      }).success,
    ).toBe(false);
    const query = RequirementListQuery.schema.parse({
      s: 'app-req-0123',
      module: 'NONE',
      priority: 'MEDIUM',
    });
    expect(requirementFilters(projectId, 'APP', query)).toEqual({
      projectId,
      moduleId: null,
      priority: 'MEDIA',
      OR: [
        { title: { contains: 'app-req-0123', mode: 'insensitive' } },
        { serial: 123n },
      ],
    });
    expect(requirementFilters(otherId, 'OTHER', query).OR).toEqual([
      { title: { contains: 'app-req-0123', mode: 'insensitive' } },
    ]);
    expect(requirementCode('APP', 123_456n)).toBe('APP-REQ-123456');
  });

  it('binds opaque paging to its resource, project and filters', () => {
    const scope = pageScope(['requirements', projectId, 'ACTIVE']);
    const cursor = encodeCursor(scope, requirementId);
    const page = requirementPage(
      [{ id: requirementId }, { id: followingId }],
      1,
      scope,
      (row) => row.id,
    );
    expect(page).toEqual({ items: [requirementId], nextCursor: cursor });
    expect(decodeCursor(scope, cursor)).toBe(requirementId);
    expect(() =>
      decodeCursor(pageScope(['requirements', otherId, 'ACTIVE']), cursor),
    ).toThrow();
    expect(() =>
      decodeCursor(pageScope(['requirements', projectId, 'ARCHIVED']), cursor),
    ).toThrow();
    expect(() => decodeCursor(scope, 'invalid')).toThrow();
  });
});
