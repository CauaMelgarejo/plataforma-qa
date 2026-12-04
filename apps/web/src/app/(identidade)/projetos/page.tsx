import { requireIdentity } from '@/features/identity/server';
import { ProjectList } from '@/features/projects/project-pages';

export const metadata = { title: 'Projetos' };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ s?: string; state?: string }>;
}) {
  const [identity, query] = await Promise.all([
    requireIdentity(),
    searchParams,
  ]);
  return (
    <ProjectList
      identity={identity}
      search={typeof query.s === 'string' ? query.s : ''}
      state={query.state === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE'}
    />
  );
}
