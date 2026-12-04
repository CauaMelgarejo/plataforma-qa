import { IdentityMessage } from '@/features/identity/account';

export const metadata = { title: 'Sessão expirada' };

export default function Page() {
  return <IdentityMessage expired />;
}
