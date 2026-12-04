import type { components } from '@qa/contracts';

export const roleLabels = {
  ADM: 'Administrador',
  LQA: 'QA Lead',
  QA: 'QA',
  DEV: 'Dev',
  LD: 'Dev Lead',
  VIS: 'Viewer',
} as const;

export type RoleCode = Schema<'RoleResponse'>['code'];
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
  permissions: [
    'admin.roles.read',
    'admin.permissions.read',
    'admin.user-roles.read',
    'admin.user-roles.update',
    'admin.user-permissions.read',
    'admin.user-permissions.update',
  ],
};

export type Schema<Name extends keyof components['schemas']> =
  components['schemas'][Name];
export type Reason = Schema<'ReasonInput'>['reason'];
export type Effect = Schema<'UpdateUserPermissionInput'>['effect'];
export type Page<T> = { items: T[]; nextCursor: string | null };
export type Items<T> = { items: T[] };

export type Identity = Schema<'CurrentUserResponse'>;
export type Session = Schema<'SessionResponse'>;
export type UserSummary = Schema<'UserSummaryResponse'>;
export type Team = Schema<'TeamResponse'>;
export type Member = Schema<'TeamMemberResponse'>;
export type Invitation = Schema<'InvitationResponse'>;
export type Role = Schema<'RoleResponse'>;
export type Permission = Schema<'PermissionResponse'>;
export type UserPermission = Schema<'UserPermissionResponse'>;
