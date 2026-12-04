import { IdentityMessage } from '@/features/identity/account';

export const metadata = { title: 'Acesso negado' };

export default function Page() {
  return <IdentityMessage />;
}
