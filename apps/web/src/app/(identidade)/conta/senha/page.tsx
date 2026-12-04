import { ChangePassword } from '@/features/identity/account';
import { requireIdentity } from '@/features/identity/server';

export const metadata = { title: 'Alterar senha' };

export default async function Page() {
  const identity = await requireIdentity();
  return <ChangePassword identity={identity} />;
}
