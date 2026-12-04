'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/feedback/states';
import { Badge, Button, Card } from '@/components/ui/primitives';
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
      <h2>Módulos</h2>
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
          <p>
            Use a paginação para encontrar o irmão que ficará depois deste
            módulo.
          </p>
          {reorder(ordered, null, 'Enviar ao fim deste nível')}
          <Button variant="secondary" onClick={() => setOrdered(undefined)}>
            Cancelar ordenação
          </Button>
        </Card>
      )}
      {can('create') && activeState === 'ACTIVE' && (
        <details>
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
        {(rows) =>
          rows.length ? (
            <ul className="qa-project-list">
              {rows.map((row) => (
                <li key={row.id}>
                  <Card>
                    <div className="qa-actions">
                      <strong>{row.name}</strong>
                      <Badge>{stateLabel(row.state)}</Badge>
                      <span>{row.code}</span>
                      <Button
                        variant="secondary"
                        onClick={() => setAncestors([...ancestors, row])}
                      >
                        Abrir submódulos de {row.name}
                      </Button>
                    </div>
                    {row.state === 'ACTIVE' && can('update') && (
                      <details>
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
                          (ordered.parentId ?? null) ===
                            (row.parentId ?? null) ? (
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
                      {can(
                        row.state === 'ACTIVE' ? 'archive' : 'reactivate',
                      ) && (
                        <ActionForm
                          method="POST"
                          path={
                            childCollection +
                            '/' +
                            row.id +
                            (row.state === 'ACTIVE'
                              ? '/archive'
                              : '/reactivate')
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
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum módulo neste nível" />
          )
        }
      </Listing>
    </>
  );
}
