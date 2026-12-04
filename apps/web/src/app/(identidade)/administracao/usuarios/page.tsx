import { Users } from '@/features/identity/admin-users';
import { requireIdentity } from '@/features/identity/server';
import { access } from '@/features/identity/types';

export const metadata = { title: 'Administração de usuários' };

export default async function Page() {
  const identity = await requireIdentity(access.users);
  return <Users identity={identity} />;
}
