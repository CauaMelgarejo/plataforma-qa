'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/states';
import { Button, Card, Link } from '@/components/ui/primitives';
import { showDate } from '@/features/identity/common';
import {
  ActionForm,
  Field,
  Listing,
  text,
} from '@/features/projects/resources';
import { caseStateLabel, type CaseState, type TestCase } from './case-model';

type RequirementOption = { id: string; code: string; title: string };
type RequirementLink = {
  id: string;
  requirementId: string;
  code: string;
  title: string;
  linkedAt: string;
  unlinkedAt: string | null;
};
type CaseLink = Omit<RequirementLink, 'requirementId'> & {
  caseId: string;
  state: CaseState;
};

export function CaseRequirements({
  api,
  page,
  scenario,
  editable,
  refresh,
}: {
  api: string;
  page: string;
  scenario: TestCase;
  editable: boolean;
  refresh: () => void;
}) {
  const [term, setTerm] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [choice, setChoice] = useState<RequirementOption>();
  const path = api + '/cases/' + scenario.id + '/requirements';

  return (
    <section className="qa-stack" aria-label="Requisitos vinculados">
      <h3>Requisitos vinculados</h3>
      {editable && (
        <details>
          <summary>Associar requisito</summary>
          <form
            className="qa-form"
            onSubmit={(event) => {
              event.preventDefault();
              setTerm(text(new FormData(event.currentTarget), 'requirement'));
            }}
          >
            <Field
              name="requirement"
              label="Pesquisar requisito para associação"
              value={term}
            />
            <Button type="submit" variant="secondary">
              Buscar requisitos
            </Button>
          </form>
          <Listing<RequirementOption>
            path={api + '/requirements'}
            filters={{ s: term, state: 'ACTIVE' }}
          >
            {(rows) =>
              rows.length ? (
                <ul className="qa-project-list">
                  {rows.map((item) => (
                    <li key={item.id}>
                      <Button
                        variant="secondary"
                        aria-pressed={item.id === choice?.id}
                        onClick={() => setChoice(item)}
                      >
                        {item.code} · {item.title}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Nenhum requisito ativo encontrado" />
              )
            }
          </Listing>
          {choice && (
            <ActionForm
              method="PUT"
              path={path + '/' + choice.id}
              label="Vincular requisito"
              confirm={
                scenario.state === 'APPROVED'
                  ? 'Vincular o requisito e retornar o cenário para Rascunho?'
                  : undefined
              }
              build={() => ({
                linked: true,
                expectedRevision: scenario.revision,
              })}
              after={() => {
                setChoice(undefined);
                refresh();
              }}
            >
              <p>
                Selecionado: {choice.code} · {choice.title}
              </p>
            </ActionForm>
          )}
        </details>
      )}
      <Button
        variant="secondary"
        aria-pressed={showHistory}
        onClick={() => setShowHistory(!showHistory)}
      >
        Incluir vínculos encerrados
      </Button>
      <Listing<RequirementLink>
        path={path}
        revision={scenario.revision}
        filters={{ linkState: showHistory ? 'ALL' : 'ACTIVE' }}
      >
        {(rows) =>
          rows.length ? (
            <ul className="qa-project-list">
              {rows.map((row) => (
                <li key={row.id}>
                  <Card>
                    <Link href={page + '/requisitos/' + row.requirementId}>
                      {row.code} · {row.title}
                    </Link>
                    <p>Vínculo registrado em {showDate(row.linkedAt)}</p>
                    {row.unlinkedAt && (
                      <p>Vínculo encerrado em {showDate(row.unlinkedAt)}</p>
                    )}
                    {editable && !row.unlinkedAt && (
                      <ActionForm
                        method="PUT"
                        path={path + '/' + row.requirementId}
                        label="Desvincular requisito"
                        confirm={
                          scenario.state === 'APPROVED'
                            ? 'Desvincular o requisito e retornar o cenário para Rascunho?'
                            : 'Desvincular este requisito? O vínculo continuará no histórico.'
                        }
                        build={() => ({
                          linked: false,
                          expectedRevision: scenario.revision,
                        })}
                        after={refresh}
                      />
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum requisito vinculado" />
          )
        }
      </Listing>
    </section>
  );
}

export function RequirementCaseLinks({
  path,
  page,
}: {
  path: string;
  page: string;
}) {
  const [showHistory, setShowHistory] = useState(false);
  return (
    <section className="qa-stack" aria-label="Cenários vinculados">
      <h3>Cenários vinculados</h3>
      <Button
        variant="secondary"
        aria-pressed={showHistory}
        onClick={() => setShowHistory(!showHistory)}
      >
        Incluir vínculos encerrados
      </Button>
      <Listing<CaseLink>
        path={path + '/cases'}
        filters={{ linkState: showHistory ? 'ALL' : 'ACTIVE' }}
      >
        {(rows) =>
          rows.length ? (
            <ul className="qa-project-list">
              {rows.map((row) => (
                <li key={row.id}>
                  <Card>
                    <div className="qa-actions">
                      <Link href={page + '/cenarios/' + row.caseId}>
                        {row.code} · {row.title}
                      </Link>
                      <StatusIndicator>
                        {caseStateLabel(row.state)}
                      </StatusIndicator>
                    </div>
                    <p>Vínculo registrado em {showDate(row.linkedAt)}</p>
                    {row.unlinkedAt && (
                      <p>Vínculo encerrado em {showDate(row.unlinkedAt)}</p>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhum cenário vinculado" />
          )
        }
      </Listing>
    </section>
  );
}
