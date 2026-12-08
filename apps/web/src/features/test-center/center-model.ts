import type { paths } from '@qa/contracts';

export const centerRoute = '/central-testes';
export type CenterTab = 'executar' | 'resultados';

export type CenterQuery = {
  projeto?: string;
  plano?: string;
  suite?: string;
  view?: 'biblioteca' | 'historico';
  aba?: CenterTab;
  execucao?: string;
  cenario?: string;
  execBusca?: string;
  execResultado?: string;
  execResponsavel?: string;
  execPrioridade?: string;
  execPagina?: string;
  s?: string;
  moduleId?: string;
  classification?: string;
  priority?: string;
  complexity?: string;
  state?: string;
  cursor?: string[];
};

type RawQuery = Record<string, string | string[] | undefined>;

export function centerQuery(raw: RawQuery): CenterQuery {
  const value = (key: string) => {
    const entry = raw[key];
    return typeof entry === 'string' ? entry : undefined;
  };
  const id = (key: string) => {
    const candidate = value(key);
    return candidate &&
      /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(candidate)
      ? candidate.toLowerCase()
      : undefined;
  };
  const view = value('view');
  const aba = value('aba');
  const execPagina = value('execPagina');
  const cursor = raw.cursor;
  return {
    projeto: id('projeto'),
    plano: id('plano'),
    suite: id('suite'),
    view: view === 'biblioteca' || view === 'historico' ? view : undefined,
    aba: aba === 'executar' || aba === 'resultados' ? aba : undefined,
    execucao: id('execucao'),
    cenario: value('cenario') === 'novo' ? 'novo' : id('cenario'),
    execBusca: value('execBusca')?.slice(0, 120),
    execResultado: value('execResultado')?.slice(0, 20),
    execResponsavel: id('execResponsavel'),
    execPrioridade: value('execPrioridade')?.slice(0, 20),
    execPagina:
      execPagina && /^[1-9]\d{0,6}$/.test(execPagina) ? execPagina : undefined,
    s: value('s')?.slice(0, 120),
    moduleId: id('moduleId'),
    classification: value('classification')?.slice(0, 80),
    priority: value('priority')?.slice(0, 20),
    complexity: value('complexity')?.slice(0, 8),
    state: value('state')?.slice(0, 20),
    cursor: (Array.isArray(cursor) ? cursor : cursor ? [cursor] : [])
      .filter((entry) => /^[A-Za-z0-9._~-]{1,512}$/.test(entry))
      .slice(-10),
  };
}

export function centerUrl(query: CenterQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value))
      value.forEach((entry) => params.append(key, entry));
    else if (value) params.set(key, value);
  }
  return params.size ? centerRoute + '?' + params.toString() : centerRoute;
}

export function centerReturn(value: unknown, projectId: string) {
  if (
    typeof value !== 'string' ||
    !value.startsWith(centerRoute + '?') ||
    value.length > 8500
  )
    return undefined;
  const params = new URLSearchParams(value.slice(centerRoute.length + 1));
  const query = centerQuery({
    ...Object.fromEntries(params),
    cursor: params.getAll('cursor'),
  });
  return query.projeto === projectId ? centerUrl(query) : undefined;
}

export const baseFor = (projectId: string) =>
  '/projects/' + projectId + '/test-plans';

export const planLabels = {
  DRAFT: 'Rascunho',
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluído',
  ARCHIVED: 'Arquivado',
} as const;

type PlanBase = '/api/v1/projects/{projectId}/test-plans';
type PlanPath = `${PlanBase}/{planId}`;

export type PlansPage =
  paths[PlanBase]['get']['responses'][200]['content']['application/json'];
export type Plan = PlansPage['items'][number];
export type PlanState = Plan['state'];
export type PlanDetails =
  paths[PlanPath]['get']['responses'][200]['content']['application/json'];
export type Suite = PlanDetails['suites'][number];
export type HistoryItem =
  paths[`${PlanPath}/history`]['get']['responses'][200]['content']['application/json']['items'][number];
export type LibraryCase =
  paths[`${PlanBase}/library`]['get']['responses'][200]['content']['application/json']['items'][number];

export function centerContext(query: CenterQuery): CenterQuery {
  return { projeto: query.projeto, plano: query.plano, suite: query.suite };
}
