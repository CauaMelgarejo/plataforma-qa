import { TokenForm } from '@/features/identity/public-forms';

export const metadata = { title: 'Aceitar convite' };

export default function Page() {
  return <TokenForm kind="invitation" />;
}
