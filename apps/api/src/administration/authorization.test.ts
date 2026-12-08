import { describe, expect, it } from 'vitest';
import { evaluateAuthorization, hasGlobalCapability } from './authorization';

describe('autorização administrativa por perfil único', () => {
  it('autoriza somente operações administrativas reconhecidas para QA ativo', () => {
    const access = evaluateAuthorization({
      functionalRole: 'QA',
      disabledAt: null,
    });
    expect(access.role).toBe('QA');
    for (const code of [
      'admin.users.read',
      'admin.users.profile.update',
      'admin.invitations.issue',
      'admin.teams.create',
    ]) {
      expect(hasGlobalCapability(access, code)).toBe(true);
    }
    expect(hasGlobalCapability(access, 'admin.user-permissions.update')).toBe(
      false,
    );
    expect(hasGlobalCapability(access, 'unregistered')).toBe(false);
    expect(
      hasGlobalCapability(access, 'admin.users.read', {
        kind: 'project',
        id: 'test',
      }),
    ).toBe(false);
  });

  it('nega administração a Visualizador, conta desativada e conta ausente', () => {
    expect(
      evaluateAuthorization({ functionalRole: 'VIS', disabledAt: null }),
    ).toEqual({ role: 'VIS', capabilities: [] });
    expect(
      evaluateAuthorization({ functionalRole: 'QA', disabledAt: new Date() }),
    ).toEqual({ role: null, capabilities: [] });
    expect(evaluateAuthorization(null)).toEqual({
      role: null,
      capabilities: [],
    });
  });
});
