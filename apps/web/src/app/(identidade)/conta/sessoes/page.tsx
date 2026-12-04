import { Sessions } from '@/features/identity/account';
import { requireIdentity } from '@/features/identity/server';

export const metadata = { title: 'Minhas sessões' };

export default async function Page() {
  const identity = await requireIdentity();
  return <Sessions identity={identity} />;
}
