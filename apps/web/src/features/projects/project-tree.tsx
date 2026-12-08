'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/states';
import { Button, Card } from '@/components/ui/primitives';
import { allowed, paths, stateLabel, type Project } from './project-pages';
import { ActionForm, Field, Listing, text } from './resources';

export type ProjectModule = {
  id: string;
  name: string;
  code: string;
  parentId?: string | null;
  state: 'ACTIVE' | 'ARCHIVED';
  hasChildren?: boolean;
};

export function ProjectTree({
  project,
  refreshProject,
}: {
  project: Project;
  refreshProject: () => void;
}) {
  const { api } = paths(project.id);
  const [ancestors, setAncestors] = useState<ProjectModule[]>([]);
  const [activeState, setState] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [selectedMove, setSelectedMove] = useState<ProjectModule>();
  const [selectedId, selectModule] = useState<string>();
  const [ordered, setOrdered] = useState<ProjectModule>();
  const parent = ancestors.at(-1);
  const editable = project.state === 'ACTIVE';
  const revision = { expectedTreeRevision: project.treeRevision };
  const can = (code: string) =>
    editable && allowed(project, 'prj.modules.' + code);
  const childCollection = api + '/modules';
  function reorder(node: ProjectModule, anchor: string | null, label: string) {
    return (
      <ActionForm
        method="PUT"
        path={childCollection + '/order'}
        label={label}
        after={() => {
          setOrdered(undefined);
          refreshProject();
        }}
        build={() => ({
          ...revision,
          parentId: node.parentId ?? null,
          moduleId: node.id,
          beforeId: anchor,
        })}
      />
    );
  }
  return (
    <>
      <h1 tabIndex={-1}>Módulos</h1>
      <p className="qa-support">
        Explore os níveis da árvore para localizar módulos e submódulos.
      </p>
      <nav aria-label="Nível da árvore" className="qa-actions">
        <Button variant="secondary" onClick={() => setAncestors([])}>
          Raiz
        </Button>
        {ancestors.map((node, index) => (
          <Button
            key={node.id}
            variant="secondary"
            onClick={() => setAncestors(ancestors.slice(0, index + 1))}
          >
            {node.name}
          </Button>
        ))}
      </nav>
      <div className="qa-actions">
        <Button
          variant="secondary"
          onClick={() => setState('ACTIVE')}
          aria-pressed={activeState === 'ACTIVE'}
        >
          Ativos
        </Button>
        <Button
          variant="secondary"
          onClick={() => setState('ARCHIVED')}
          aria-pressed={activeState === 'ARCHIVED'}
        >
          Arquivados
        </Button>
      </div>
      {selectedMove && (
        <Card>
          <h3>Mover {selectedMove.name}</h3>
          <p>Destino selecionado: {parent?.name ?? 'Raiz'}.</p>
          <ActionForm
            method="POST"
            path={childCollection + '/' + selectedMove.id + '/move'}
            label="Mover para este nível"
            build={() => ({ ...revision, parentId: parent?.id ?? null })}
            after={() => {
              setSelectedMove(undefined);
              refreshProject();
            }}
          />
          <Button
            variant="secondary"
            onClick={() => setSelectedMove(undefined)}
          >
            Cancelar movimentação
          </Button>
        </Card>
      )}
      {ordered && (
        <Card>
          <h3>Ordenar {ordered.name}</h3>
          <p>Selecione na estrutura o módulo que ficará depois deste módulo.</p>
          {reorder(ordered, null, 'Enviar ao fim deste nível')}
          <Button variant="secondary" onClick={() => setOrdered(undefined)}>
            Cancelar ordenação
          </Button>
        </Card>
      )}
      {can('create') && activeState === 'ACTIVE' && (
        <details className="qa-project-disclosure">
          <summary>Novo módulo neste nível</summary>
          <ActionForm
            method="POST"
            path={childCollection}
            label="Criar módulo"
            after={refreshProject}
            build={(form) => ({
              ...revision,
              parentId: parent?.id ?? null,
              name: text(form, 'name'),
            })}
          >
            <Field name="name" label="Nome do módulo" required />
          </ActionForm>
        </details>
      )}
      <Listing<ProjectModule>
        path={childCollection}
        filters={{ parentId: parent?.id, state: activeState }}
        revision={project.treeRevision}
      >
        {(rows) => {
          const row = rows.find(({ id }) => id === selectedId) ?? rows[0];
          if (!row) return <EmptyState title="Nenhum módulo neste nível" />;
          return (
            <div className="qa-project-split qa-module-split">
              <Card heading="Estrutura">
                <ul className="qa-module-items">
                  {rows.map((module) => (
                    <li key={module.id}>
                      <button
                        type="button"
                        aria-pressed={row.id === module.id}
                        onClick={() => selectModule(module.id)}
                      >
                        {module.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card heading={row.name} className="qa-stack">
                <div className="qa-actions">
                  <code>{row.code}</code>
                  <StatusIndicator>{stateLabel(row.state)}</StatusIndicator>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setAncestors([...ancestors, row]);
                      selectModule(undefined);
                    }}
                  >
                    Abrir submódulos de {row.name}
                  </Button>
                </div>
                {row.state === 'ACTIVE' && can('update') && (
                  <details className="qa-project-disclosure">
                    <summary>Editar {row.name}</summary>
                    <ActionForm
                      method="PATCH"
                      path={childCollection + '/' + row.id}
                      label="Salvar nome"
                      after={refreshProject}
                      build={(form) => ({
                        ...revision,
                        name: text(form, 'name'),
                      })}
                    >
                      <Field
                        name="name"
                        label="Nome"
                        value={row.name}
                        required
                      />
                    </ActionForm>
                  </details>
                )}
                <div className="qa-actions">
                  {row.state === 'ACTIVE' && can('move') && (
                    <Button
                      variant="secondary"
                      onClick={() => setSelectedMove(row)}
                    >
                      Mover {row.name}
                    </Button>
                  )}
                  {row.state === 'ACTIVE' &&
                    can('order') &&
                    (ordered?.id === row.id ? null : ordered &&
                      (ordered.parentId ?? null) === (row.parentId ?? null) ? (
                      reorder(
                        ordered,
                        row.id,
                        'Posicionar antes de ' + row.name,
                      )
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => setOrdered(row)}
                      >
                        Ordenar {row.name}
                      </Button>
                    ))}
                  {can(row.state === 'ACTIVE' ? 'archive' : 'reactivate') && (
                    <ActionForm
                      method="POST"
                      path={
                        childCollection +
                        '/' +
                        row.id +
                        (row.state === 'ACTIVE' ? '/archive' : '/reactivate')
                      }
                      label={
                        row.state === 'ACTIVE'
                          ? 'Arquivar módulo'
                          : 'Reativar módulo'
                      }
                      confirm="Confirmar a alteração de situação deste módulo?"
                      after={refreshProject}
                      build={() => revision}
                    />
                  )}
                </div>
              </Card>
            </div>
          );
        }}
      </Listing>
    </>
  );
}
