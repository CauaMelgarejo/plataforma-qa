import { describe, expect, it } from 'vitest';
import {
  type AuthorizationRecord,
  essentialAdministrationCodes,
  evaluateAuthorization,
  hasEffectiveAdministrator,
  hasGlobalCapability,
} from './authorization';

function admin(denied: readonly string[] = []): AuthorizationRecord {
  return {
    disabledAt: null,
    roles: [
      {
        role: {
          code: 'ADM',
          permissions: essentialAdministrationCodes.map((code) => ({
            permission: { code },
          })),
        },
      },
    ],
    permissions: denied.map((code) => ({
      effect: 'DENY',
      permission: { code },
    })),
  };
}

describe('autorização administrativa', () => {
  it('nega escopo de projeto e códigos não catalogados mesmo com registro', () => {
    const account = admin();
    account.roles[0]?.role.permissions.push({
      permission: { code: 'qa.project.read' },
    });
    const authority = evaluateAuthorization(account);
    expect(hasGlobalCapability(authority, 'admin.users.read')).toBe(true);
    expect(
      hasGlobalCapability(authority, 'admin.users.read', {
        kind: 'project',
        id: 'ficticio',
      }),
    ).toBe(false);
    expect(hasGlobalCapability(authority, 'qa.project.read')).toBe(false);
  });

  it('prioriza DENY sobre múltiplos perfis e base individual', () => {
    const account = admin(['admin.invitations.issue']);
    for (const code of ['QA', 'LQA'] as const) {
      account.roles.push({
        role: {
          code,
          permissions: [{ permission: { code: 'admin.invitations.issue' } }],
        },
      });
    }
    account.permissions.push({
      effect: 'ALLOW',
      permission: { code: 'admin.invitations.issue' },
    });
    const authority = evaluateAuthorization(account);
    expect(authority.roleCodes).toEqual(['ADM', 'LQA', 'QA']);
    expect(hasGlobalCapability(authority, 'admin.invitations.issue')).toBe(
      false,
    );
  });

  it('limita a concessão individual a convites e não atribui perfis', () => {
    const authority = evaluateAuthorization({
      disabledAt: null,
      roles: [],
      permissions: [
        { effect: 'ALLOW', permission: { code: 'admin.invitations.issue' } },
        { effect: 'ALLOW', permission: { code: 'admin.users.read' } },
      ],
    });
    expect(authority).toEqual({
      roleCodes: [],
      capabilities: ['admin.invitations.issue'],
    });
  });

  it('recusa autoridade de conta desativada e de conta ausente', () => {
    const account = admin();
    account.disabledAt = new Date(0);
    expect(evaluateAuthorization(account)).toEqual({
      roleCodes: [],
      capabilities: [],
    });
    expect(evaluateAuthorization(null)).toEqual({
      roleCodes: [],
      capabilities: [],
    });
  });

  it('não soma permissões essenciais entre administradores distintos', () => {
    const left = admin(['admin.users.read']);
    const right = admin(['admin.user-roles.update']);
    expect(hasEffectiveAdministrator([left, right])).toBe(false);
    expect(hasEffectiveAdministrator([left, right, admin()])).toBe(true);
  });

  it('não considera o perfil ADM revogado ou um ADM desativado como recuperação', () => {
    const revoked = admin();
    revoked.roles = [];
    const disabled = admin();
    disabled.disabledAt = new Date(0);
    expect(hasEffectiveAdministrator([revoked, disabled])).toBe(false);
  });
});
