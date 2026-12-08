import type { Page } from '@/features/identity/types';

export type CaseFormat = 'TRADITIONAL' | 'BDD';
export type CaseState = 'DRAFT' | 'APPROVED' | 'ARCHIVED';
export type CaseKeyword = 'GIVEN' | 'WHEN' | 'THEN' | 'AND' | 'BUT';

export type TestStep = {
  id: string;
  position: number;
  action?: string | null;
  expected?: string | null;
  keyword?: CaseKeyword | null;
  text?: string | null;
};

export type TestCase = {
  id: string;
  code: string;
  title: string;
  description: string;
  moduleId: string | null;
  format: CaseFormat;
  state: CaseState;
  classificationCode: string;
  classificationLabel: string;
  priority: string;
  complexity: number;
  preconditions: string | null;
  responsibleId: string | null;
  testData: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  revision: string;
  steps: TestStep[];
};

export type Settings = {
  classifications: { code: string; label: string; active: boolean }[];
  complexities: { value: number; active: boolean }[];
};

export type CaseSearch = {
  s: string;
  state: string;
  cursors: string[];
  centerBack?: string;
};

export type CoverageValue = {
  status: 'AVAILABLE' | 'NOT_AVAILABLE';
  value: number | null;
};

export type CoverageSummary = {
  activeRequirementCount: number;
  coveredRequirementCount: number;
  requirementCoverage: CoverageValue;
  validatedCoverage: CoverageValue;
};

export type CaseListPage = Page<Omit<TestCase, 'steps'>>;

export const caseStates = [
  { id: 'DRAFT', label: 'Rascunho' },
  { id: 'APPROVED', label: 'Aprovado' },
  { id: 'ARCHIVED', label: 'Arquivado' },
];

export const caseFormats = [
  { id: 'TRADITIONAL', label: 'Tradicional' },
  { id: 'BDD', label: 'BDD' },
];

export const casePriorities = [
  { id: 'LOW', label: 'Baixa' },
  { id: 'MEDIUM', label: 'Média' },
  { id: 'HIGH', label: 'Alta' },
  { id: 'CRITICAL', label: 'Crítica' },
];

export const caseKeywords = [
  { id: 'GIVEN', label: 'Dado' },
  { id: 'WHEN', label: 'Quando' },
  { id: 'THEN', label: 'Então' },
  { id: 'AND', label: 'E' },
  { id: 'BUT', label: 'Mas' },
];

export function caseStateLabel(state: CaseState) {
  return caseStates.find(({ id }) => id === state)?.label ?? state;
}

export function readCaseSearch(query: {
  s?: string;
  state?: string;
  cursor?: string | string[];
}): CaseSearch {
  const cursors =
    typeof query.cursor === 'string' ? [query.cursor] : (query.cursor ?? []);
  return {
    s: typeof query.s === 'string' ? query.s.trim().slice(0, 120) : '',
    state: caseStates.some(({ id }) => id === query.state)
      ? (query.state ?? '')
      : '',
    cursors: cursors
      .filter((entry) => /^[A-Za-z0-9_-]{1,240}$/.test(entry))
      .slice(-12),
  };
}

export function caseQuery(search: CaseSearch, back = '') {
  const params = new URLSearchParams();
  if (search.s) params.set('s', search.s);
  if (search.state) params.set('state', search.state);
  search.cursors
    .slice(-12)
    .forEach((cursor) => params.append('cursor', cursor));
  if (back) params.set('voltar', back);
  if (search.centerBack) params.set('retornoCentral', search.centerBack);
  return params.size ? '?' + params.toString() : '';
}

const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
export function formatCoverage(coverage?: CoverageValue) {
  return coverage?.status === 'AVAILABLE' && typeof coverage.value === 'number'
    ? percent.format(coverage.value) + '%'
    : 'N/D';
}
