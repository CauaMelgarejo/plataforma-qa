import { TokenForm } from '@/features/identity/public-forms';

export const metadata = { title: 'Redefinir senha' };

export default function Page() {
  return <TokenForm kind="reset" />;
}
