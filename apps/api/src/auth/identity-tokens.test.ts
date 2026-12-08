import { describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { IdentityDatabase } from '../database/identity-database';
import { AuthService } from './auth.service';
import { AccountSecurity } from './account-security';
import { IdentityDelivery } from './identity-delivery';
import { IdentityRateLimit } from './identity-rate-limit';
import { IdentityTokens } from './identity-tokens';

vi.mock('../administration/authorization', () => ({
  loadAuthorization: vi.fn(async () => ({
    role: 'VIS',
    capabilities: [],
  })),
  lockAdministration: vi.fn(),
}));

describe('emissão de convites por perfil', () => {
  it('nega Visualizador antes de consultar destinatário ou enfileirar entrega', async () => {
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

    for (const email of [
      'existente@example.test',
      'indisponivel@example.test',
      'nova@example.test',
    ]) {
      await expect(service.issue(request, email)).rejects.toMatchObject({
        status: 403,
      });
    }
    expect(enqueue).not.toHaveBeenCalled();
    expect(invitationActor).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });
});
