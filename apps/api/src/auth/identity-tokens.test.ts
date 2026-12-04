import { describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { IdentityDatabase } from '../database/identity-database';
import { AuthService } from './auth.service';
import { AccountSecurity } from './account-security';
import { IdentityDelivery } from './identity-delivery';
import { IdentityRateLimit } from './identity-rate-limit';
import { IdentityTokens, invitationReceipt } from './identity-tokens';

vi.mock('../administration/authorization', () => ({
  loadAuthorization: vi.fn(async () => ({
    roleCodes: [],
    capabilities: ['admin.invitations.issue'],
  })),
  lockAdministration: vi.fn(),
}));

describe('emissão delegada de convites', () => {
  it('responde com 202 e corpo neutro, sem aguardar consulta de estado ou entrega', async () => {
    const transaction = vi.fn();
    const database = {
      $transaction: transaction,
    } as unknown as IdentityDatabase;
    const requireSession = vi.fn(async () => ({ userId: 'ator-teste' }));
    const auth = { requireSession } as unknown as AuthService;
    const invitationActor = vi.fn();
    const rates = { invitationActor } as unknown as IdentityRateLimit;
    const enqueue = vi.fn(() => true);
    const delivery = { enqueue } as unknown as IdentityDelivery;
    const service = new IdentityTokens(
      database,
      auth,
      new AccountSecurity(),
      rates,
      delivery,
    );
    const request = { method: 'POST' } as Request;

    const replies = await Promise.all([
      service.issue(request, 'existente@example.test'),
      service.issue(request, 'indisponivel@example.test'),
      service.issue(request, 'nova@example.test'),
    ]);
    for (const answer of replies) {
      expect(answer).toEqual({ status: 202, body: invitationReceipt });
      expect(Object.keys(answer.body)).toEqual(['message']);
    }
    expect(enqueue).toHaveBeenCalledTimes(3);
    expect(invitationActor).toHaveBeenCalledTimes(3);
    expect(transaction).not.toHaveBeenCalled();
  });
});
