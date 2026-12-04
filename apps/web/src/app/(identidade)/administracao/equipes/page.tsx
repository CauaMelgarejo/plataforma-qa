import { Teams } from '@/features/identity/admin-teams';
import { requireIdentity } from '@/features/identity/server';
import { access } from '@/features/identity/types';

export const metadata = { title: 'Administração de equipes' };

export default async function Page() {
  const identity = await requireIdentity(access.teams);
  return <Teams identity={identity} />;
}
