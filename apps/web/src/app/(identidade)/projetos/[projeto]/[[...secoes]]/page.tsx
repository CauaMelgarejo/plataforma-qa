import { notFound } from 'next/navigation';
import { requireIdentity } from '@/features/identity/server';
import { ProjectPage } from '@/features/projects/project-pages';
import { readCaseSearch } from '@/features/cases/case-model';
import { centerReturn } from '@/features/test-center/center-model';

export const metadata = { title: 'Projeto' };

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const sections = new Set([
  'modulos',
  'membros',
  'equipes',
  'requisitos',
  'cenarios',
  'rastreabilidade',
  'configuracoes',
]);

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ projeto: string; secoes?: string[] }>;
  searchParams: Promise<{
    voltar?: string;
    s?: string;
    state?: string;
    cursor?: string | string[];
    priority?: string;
    origem?: string;
    retornoCentral?: string;
  }>;
}) {
  const [identity, route, query] = await Promise.all([
    requireIdentity(),
    params,
    searchParams,
  ]);
  const parts = route.secoes ?? [];
  const [section, item, action] = parts;
  if (
    !uuid.test(route.projeto) ||
    (section && !sections.has(section)) ||
    parts.length > 3 ||
    (item &&
      ((section !== 'requisitos' && section !== 'cenarios') ||
        (item !== 'novo' &&
          !(section === 'cenarios' && item === 'configuracoes') &&
          !uuid.test(item)))) ||
    (action &&
      (section !== 'cenarios' ||
        !item ||
        !uuid.test(item) ||
        action !== 'editar'))
  )
    notFound();
  const back = new URLSearchParams();
  if (typeof query.voltar === 'string') {
    const previous = new URLSearchParams(query.voltar);
    const search = previous.get('s');
    const state = previous.get('state');
    if (search) back.set('s', search.slice(0, 120));
    if (state === 'ACTIVE' || state === 'ARCHIVED') back.set('state', state);
  }
  return (
    <ProjectPage
      identity={identity}
      id={route.projeto}
      parts={parts}
      back={back.toString()}
      caseSearch={{
        ...readCaseSearch(query),
        centerBack: centerReturn(query.retornoCentral, route.projeto),
      }}
      requirementSearch={{
        s: typeof query.s === 'string' ? query.s.slice(0, 120) : '',
        state: query.state === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
        priority:
          typeof query.priority === 'string' &&
          ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(query.priority)
            ? query.priority
            : '',
        matrix: query.origem === 'matriz',
      }}
    />
  );
}
