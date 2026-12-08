import type { components } from '@qa/contracts';

export const roleLabels = { QA: 'QA', VIS: 'Visualizador' } as const;
export type RoleCode = keyof typeof roleLabels;
export const access = {
  users: [
    'admin.users.read',
    'admin.users.update',
    'admin.users.deactivate',
    'admin.users.reactivate',
    'admin.sessions.revoke',
  ],
  teams: [
    'admin.teams.read',
    'admin.teams.create',
    'admin.teams.update',
    'admin.teams.archive',
    'admin.teams.members.update',
  ],
  invitations: [
    'admin.invitations.read',
    'admin.invitations.issue',
    'admin.invitations.resend',
    'admin.invitations.revoke',
  ],
};

export type Schema<Name extends keyof components['schemas']> =
  components['schemas'][Name];
export type Reason = Schema<'ReasonInput'>['reason'];
export type Page<T> = { items: T[]; nextCursor: string | null };

export type Identity = Schema<'CurrentUserResponse'>;
export type Session = Schema<'SessionResponse'>;
export type UserSummary = Schema<'UserSummaryResponse'>;
export type Team = Schema<'TeamResponse'>;
export type Member = Schema<'TeamMemberResponse'>;
export type Invitation = Schema<'InvitationResponse'>;
