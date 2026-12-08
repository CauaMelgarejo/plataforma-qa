import { requireIdentity } from '@/features/identity/server';
import { centerQuery } from '@/features/test-center/center-model';
import { TestCenter } from '@/features/test-center/central';
import '@/features/test-center/central.css';

export const metadata = { title: 'Central de Testes' };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [identity, query] = await Promise.all([
    requireIdentity(),
    searchParams,
  ]);
  return <TestCenter identity={identity} query={centerQuery(query)} />;
}
