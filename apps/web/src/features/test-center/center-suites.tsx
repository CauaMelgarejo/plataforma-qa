'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Folder, FolderOpen } from 'lucide-react';
import { EmptyState } from '@/components/feedback/states';
import { Dialog } from '@/components/ui/overlays';
import { Badge, Button, Link, Select } from '@/components/ui/primitives';
import { ActionForm, Field, text } from '@/features/projects/resources';
import {
  centerContext,
  centerUrl,
  type CenterQuery,
  type PlanDetails,
  type Suite,
} from './center-model';

type SuiteAction = 'create' | 'edit' | 'move' | 'archive';

function byParent(suites: Suite[]) {
  const groups = new Map<string | null, Suite[]>();
  for (const suite of suites) {
    const group = groups.get(suite.parentId) ?? [];
    group.push(suite);
    groups.set(suite.parentId, group);
  }
  for (const group of groups.values())
    group.sort(
      (a, b) => a.position - b.position || a.name.localeCompare(b.name),
    );
  return groups;
}

export function SuiteTree({
  suites,
  query,
}: {
  suites: Suite[];
  query: CenterQuery;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const groups = byParent(suites);
  function list(parent: string | null) {
    const nodes = groups.get(parent) ?? [];
    if (!nodes.length) return null;
    return (
      <ul className="qa-center-suite-list">
        {nodes.map((suite) => {
          const branch = groups.has(suite.id);
          const expanded = branch && !collapsed.has(suite.id);
          const Icon = expanded ? FolderOpen : Folder;
          return (
            <li key={suite.id}>
              <div className="qa-center-suite-node">
                {branch ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={
                      (expanded ? 'Recolher ' : 'Expandir ') + suite.name
                    }
                    aria-expanded={expanded}
                    onClick={() => {
                      setCollapsed((previous) => {
                        const next = new Set(previous);
                        if (next.has(suite.id)) next.delete(suite.id);
                        else next.add(suite.id);
                        return next;
                      });
                    }}
                  >
                    {expanded ? (
                      <ChevronDown size={16} aria-hidden="true" />
                    ) : (
                      <ChevronRight size={16} aria-hidden="true" />
                    )}
                  </Button>
                ) : (
                  <span className="qa-center-branch-spacer" />
                )}
                <Link
                  href={centerUrl(
                    query.aba
                      ? {
                          ...query,
                          suite: suite.id,
                          execucao: undefined,
                          execPagina: undefined,
                        }
                      : { ...centerContext(query), suite: suite.id },
                  )}
                  aria-current={suite.id === query.suite ? 'page' : undefined}
                  className="qa-center-suite-link"
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{suite.name}</span>
                  <Badge tone="neutral">
                    {suite.archived ? 'Arquivada' : suite.plannedCount}
                  </Badge>
                </Link>
              </div>
              {expanded && list(suite.id)}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <nav className="qa-center-suite-tree" aria-label="Árvore de suítes">
      {list(null) ?? <EmptyState title="Nenhuma suíte cadastrada" />}
    </nav>
  );
}

const titles = {
  create: 'Nova suíte',
  edit: 'Editar suíte',
  move: 'Mover ou reordenar suíte',
  archive: 'Arquivar suíte',
} as const;

function MoveFields({ suite, suites }: { suite: Suite; suites: Suite[] }) {
  const [parent, setParent] = useState(suite.parentId ?? '');
  const groups = byParent(suites);
  const subtree = new Set<string>([suite.id]);
  function collect(id: string) {
    for (const child of groups.get(id) ?? []) {
      subtree.add(child.id);
      collect(child.id);
    }
  }
  collect(suite.id);
  const matching = (groups.get(parent || null) ?? []).filter(
    ({ id, archived }) => !archived && id !== suite.id,
  );
  const index = (groups.get(suite.parentId) ?? [])
    .filter(({ archived }) => !archived)
    .findIndex(({ id }) => id === suite.id);
  return (
    <>
      <label className="qa-inline-field">
        Suíte pai
        <Select
          name="parentId"
          value={parent}
          onChange={(event) => setParent(event.target.value)}
        >
          <option value="">Raiz do plano</option>
          {suites
            .filter(({ id, archived }) => !archived && !subtree.has(id))
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </Select>
      </label>
      <Field
        key={parent}
        name="position"
        label="Posição"
        value={
          parent === (suite.parentId ?? '')
            ? Math.max(index, 0) + 1
            : matching.length + 1
        }
        options={Array.from({ length: matching.length + 1 }, (_, i) => ({
          id: String(i + 1),
          label: String(i + 1),
        }))}
        required
        omitPlaceholder
      />
    </>
  );
}

export function SuiteControls({
  endpoint,
  plan,
  suite,
  refresh,
}: {
  endpoint: string;
  plan: PlanDetails;
  suite?: Suite;
  refresh: () => void;
}) {
  const [action, setAction] = useState<SuiteAction>();
  const revision = { expectedRevision: plan.revision };
  const path = endpoint + '/suites';
  function after() {
    refresh();
    setAction(undefined);
  }

  return (
    <>
      <div className="qa-actions">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setAction('create')}
        >
          Nova suíte
        </Button>
        {suite && !suite.archived && (
          <>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAction('edit')}
            >
              Editar suíte
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAction('move')}
            >
              Mover ou reordenar
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAction('archive')}
            >
              Arquivar suíte
            </Button>
          </>
        )}
      </div>
      {action && (
        <Dialog
          open
          title={titles[action]}
          onOpenChange={(open) => {
            if (!open) setAction(undefined);
          }}
        >
          {action === 'create' && (
            <ActionForm
              method="POST"
              path={path}
              label="Criar suíte"
              after={after}
              build={(data) => ({
                ...revision,
                name: text(data, 'name'),
                parentId: text(data, 'parentId') || undefined,
              })}
            >
              <Field
                name="name"
                label="Nome da suíte"
                required
                maxLength={120}
              />
              <Field
                name="parentId"
                label="Suíte pai"
                value={suite?.archived ? '' : suite?.id}
                options={[
                  { id: '', label: 'Raiz do plano' },
                  ...plan.suites
                    .filter(({ archived }) => !archived)
                    .map(({ id, name }) => ({ id, label: name })),
                ]}
                omitPlaceholder
              />
            </ActionForm>
          )}
          {action === 'edit' && suite && (
            <ActionForm
              method="PATCH"
              path={path + '/' + suite.id}
              label="Salvar suíte"
              after={after}
              build={(data) => ({
                ...revision,
                name: text(data, 'name'),
              })}
            >
              <Field
                name="name"
                label="Nome da suíte"
                value={suite.name}
                required
                maxLength={120}
              />
            </ActionForm>
          )}
          {action === 'move' && suite && (
            <ActionForm
              method="POST"
              path={path + '/' + suite.id + '/move'}
              label="Mover suíte"
              after={after}
              build={(data) => ({
                ...revision,
                parentId: text(data, 'parentId') || null,
                position: Number(text(data, 'position')) - 1,
              })}
            >
              <MoveFields suite={suite} suites={plan.suites} />
            </ActionForm>
          )}
          {action === 'archive' && suite && (
            <ActionForm
              method="POST"
              path={path + '/' + suite.id + '/archive'}
              label="Confirmar arquivamento"
              after={after}
              build={(data) => ({
                ...revision,
                reason: text(data, 'reason') || undefined,
              })}
            >
              <p>
                A suíte “{suite.name}” e suas subsuítes serão arquivadas e
                ficarão disponíveis para consulta.
              </p>
              <Field
                name="reason"
                label="Justificativa (obrigatória se houver cenário já executado)"
                multiline
                maxLength={1000}
              />
            </ActionForm>
          )}
        </Dialog>
      )}
    </>
  );
}
