import { describe, expect, it } from 'vitest';
import {
  calculateProjectCapabilities,
  canCreateProject,
} from './project-authorization.service';

describe('autorização funcional global', () => {
  it('concede consulta e mutações conhecidas a QA', () => {
    const permissions = calculateProjectCapabilities('QA');
    expect(permissions).toEqual(
      expect.arrayContaining([
        'prj.read',
        'prj.update',
        'prj.recover',
        'prj.members.managers.update',
        'prj.modules.create',
        'prj.requirements.update',
        'case.edit',
        'case.settings.manage',
      ]),
    );
    expect(permissions).not.toContain('prj.permissions.manage');
  });

  it('limita Visualizador às operações de consulta funcional', () => {
    expect(calculateProjectCapabilities('VIS')).toEqual([
      'case.read',
      'prj.read',
      'prj.requirements.history.read',
      'prj.requirements.read',
      'prj.traceability.read',
    ]);
    expect(calculateProjectCapabilities(null)).toEqual([]);
  });

  it.each(['QA', 'VIS', null] as const)('decide criação para %s', (role) => {
    const access = { role, capabilities: [] };
    expect(canCreateProject(access)).toBe(role === 'QA');
  });
});
