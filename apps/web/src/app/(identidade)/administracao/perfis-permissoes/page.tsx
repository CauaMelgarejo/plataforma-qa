import { Permissions } from '@/features/identity/admin-permissions';
import { requireIdentity } from '@/features/identity/server';
import { access } from '@/features/identity/types';

export const metadata = { title: 'Administração de perfis e permissões' };

export default async function Page() {
  const identity = await requireIdentity(access.permissions);
  return <Permissions identity={identity} />;
}
