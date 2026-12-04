import { Invitations } from '@/features/identity/admin-invitations';
import { requireIdentity } from '@/features/identity/server';
import { access } from '@/features/identity/types';

export const metadata = { title: 'Administração de convites' };

export default async function Page() {
  const identity = await requireIdentity(access.invitations);
  return <Invitations identity={identity} />;
}
