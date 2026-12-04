import { describe, expect, it } from 'vitest';
import { essentialAdministrationCodes } from '../administration/authorization';
import type { RoleCode } from '../database/generated/client.js';
import {
  calculateProjectCapabilities,
  canCreateProject,
  canRecoverProject,
} from './project-authorization.service';

describe('autorização de projeto por perfil e vínculo', () => {
  it('limita o alcance sem vínculo a ADM', () => {
    expect(calculateProjectCapabilities(['ADM'], false)).toContain(
      'prj.update',
    );
    for (const role of ['LQA', 'QA', 'LD', 'DEV', 'VIS'] as const) {
      expect(calculateProjectCapabilities([role], false)).toEqual([]);
    }
    expect(calculateProjectCapabilities([], true)).toEqual([]);
  });

  it.each<{ role: RoleCode; canEdit: boolean; canManage: boolean }>([
    { role: 'ADM', canEdit: true, canManage: true },
    { role: 'LQA', canEdit: true, canManage: true },
    { role: 'QA', canEdit: true, canManage: false },
    { role: 'LD', canEdit: true, canManage: true },
    { role: 'DEV', canEdit: false, canManage: false },
    { role: 'VIS', canEdit: false, canManage: false },
  ])(
    'mantém o recorte de $role em projeto visível',
    ({ role, canEdit, canManage }) => {
      const capabilities = calculateProjectCapabilities([role], true);
      expect(capabilities).toContain('prj.read');
      expect(capabilities.includes('prj.requirements.update')).toBe(canEdit);
      expect(capabilities.includes('prj.members.managers.update')).toBe(
        canManage,
      );
      expect(capabilities).not.toContain('prj.permissions.manage');
      expect(capabilities).not.toContain('prj.recover');
    },
  );

  it('une ações de perfis vigentes e retira o alcance após encerrar o vínculo', () => {
    expect(calculateProjectCapabilities(['DEV', 'QA'], true)).toContain(
      'prj.requirements.create',
    );
    expect(calculateProjectCapabilities(['DEV', 'QA'], false)).toEqual([]);
  });

  it('limita a criação global a ADM e QA Lead', () => {
    for (const role of ['ADM', 'LQA'] as const)
      expect(canCreateProject({ roleCodes: [role], capabilities: [] })).toBe(
        true,
      );
    expect(
      canCreateProject({ roleCodes: ['QA', 'LD'], capabilities: [] }),
    ).toBe(false);
  });

  it('exige o predicado de ADM efetivo na recuperação', () => {
    const capabilities = [...essentialAdministrationCodes];
    expect(canRecoverProject({ roleCodes: ['ADM'], capabilities })).toBe(true);
    expect(
      canRecoverProject({
        roleCodes: ['ADM'],
        capabilities: capabilities.slice(1),
      }),
    ).toBe(false);
    expect(canRecoverProject({ roleCodes: ['LQA'], capabilities })).toBe(false);
  });
});
