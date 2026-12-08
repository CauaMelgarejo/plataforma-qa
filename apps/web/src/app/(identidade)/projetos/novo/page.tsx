import { redirect } from 'next/navigation';
import { requireIdentity } from '@/features/identity/server';
import { NewProject } from '@/features/projects/project-pages';

export const metadata = { title: 'Novo projeto' };

export default async function Page() {
  const identity = await requireIdentity();
  if (identity.role !== 'QA') redirect('/acesso-negado');
  return <NewProject identity={identity} />;
}
