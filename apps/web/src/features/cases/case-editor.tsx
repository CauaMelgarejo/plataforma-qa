'use client';

import { useEffect, useRef, useState } from 'react';
import { FormField } from '@/components/forms/fields';
import { ConfirmationDialog } from '@/components/ui/overlays';
import {
  Button,
  Card,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { ModuleField } from '@/features/projects/project-requirements';
import {
  ActionForm,
  Field,
  Listing,
  Resource,
  text,
  type Option,
} from '@/features/projects/resources';
import {
  caseFormats,
  caseKeywords,
  casePriorities,
  type CaseFormat,
  type CaseKeyword,
  type Settings,
  type TestCase,
  type TestStep,
} from './case-model';

type DraftStep = Omit<TestStep, 'id' | 'position'> & {
  id?: string;
  key: string;
};

function ResponsibleField({
  api,
  value,
}: {
  api: string;
  value?: string | null;
}) {
  const [selected, setSelected] = useState({
    id: value ?? '',
    label: value ? 'Responsável atual' : 'Sem responsável',
  });
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  return (
    <details>
      <summary>Responsável (opcional)</summary>
      <input type="hidden" name="responsibleId" value={selected.id} />
      <p aria-live="polite">{selected.label}</p>
      <Button
        variant="secondary"
        onClick={() => setSelected({ id: '', label: 'Sem responsável' })}
      >
        Remover responsável
      </Button>
      <FormField label="Pesquisar responsável">
        {(props) => (
          <Input
            {...props}
            maxLength={120}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                setTerm(search);
              }
            }}
          />
        )}
      </FormField>
      <Button variant="secondary" onClick={() => setTerm(search)}>
        Buscar responsáveis
      </Button>
      <Listing<Option>
        path={api + '/options/responsibles'}
        filters={{ s: term }}
      >
        {(people) =>
          people.length ? (
            <ul className="qa-project-list">
              {people.map((person) => (
                <li key={person.id}>
                  <Button
                    variant="secondary"
                    aria-pressed={selected.id === person.id}
                    onClick={() => setSelected(person)}
                  >
                    {person.label}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhuma pessoa encontrada.</p>
          )
        }
      </Listing>
    </details>
  );
}

function StepsEditor({
  format,
  steps,
  setSteps,
}: {
  format: CaseFormat;
  steps: DraftStep[];
  setSteps: (next: DraftStep[]) => void;
}) {
  const [focusKey, setFocusKey] = useState<string>();
  const headingRefs = useRef(new Map<string, HTMLHeadingElement>());
  const addButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focusKey === 'add') addButton.current?.focus();
    else if (focusKey) headingRefs.current.get(focusKey)?.focus();
  }, [focusKey, steps]);

  const update = (key: string, changes: Partial<DraftStep>) => {
    setFocusKey(undefined);
    setSteps(
      steps.map((step) => (step.key === key ? { ...step, ...changes } : step)),
    );
  };

  const move = (index: number, direction: number) => {
    const target = index + direction;
    const reordered = [...steps];
    const step = reordered[index];
    if (!step || target < 0 || target >= reordered.length) return;
    reordered.splice(index, 1);
    reordered.splice(target, 0, step);
    setFocusKey(step.key);
    setSteps(reordered);
  };

  return (
    <section className="qa-stack" aria-label="Editor de passos">
      <h3>Passos de teste</h3>
      <p>
        Complete os passos antes de aprovar. É possível salvar um rascunho
        incompleto.
      </p>
      <ol className="qa-project-list">
        {steps.map((step, index) => (
          <li key={step.key}>
            <Card className="qa-stack">
              <h4
                tabIndex={-1}
                ref={(element) => {
                  if (element) headingRefs.current.set(step.key, element);
                  else headingRefs.current.delete(step.key);
                }}
              >
                Passo {index + 1}
              </h4>
              {format === 'TRADITIONAL' ? (
                <>
                  <FormField label={'Ação do passo ' + (index + 1)}>
                    {(props) => (
                      <Textarea
                        {...props}
                        maxLength={4000}
                        value={step.action ?? ''}
                        onChange={(event) =>
                          update(step.key, { action: event.target.value })
                        }
                      />
                    )}
                  </FormField>
                  <FormField
                    label={'Resultado esperado do passo ' + (index + 1)}
                  >
                    {(props) => (
                      <Textarea
                        {...props}
                        maxLength={4000}
                        value={step.expected ?? ''}
                        onChange={(event) =>
                          update(step.key, { expected: event.target.value })
                        }
                      />
                    )}
                  </FormField>
                </>
              ) : (
                <>
                  <FormField label={'Palavra-chave do passo ' + (index + 1)}>
                    {(props) => (
                      <Select
                        {...props}
                        value={step.keyword ?? ''}
                        onChange={(event) =>
                          update(step.key, {
                            keyword:
                              (event.target.value as CaseKeyword) || undefined,
                          })
                        }
                      >
                        <option value="">Selecione</option>
                        {caseKeywords.map(({ id, label }) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </FormField>
                  <FormField label={'Texto do passo ' + (index + 1)}>
                    {(props) => (
                      <Textarea
                        {...props}
                        maxLength={4000}
                        value={step.text ?? ''}
                        onChange={(event) =>
                          update(step.key, { text: event.target.value })
                        }
                      />
                    )}
                  </FormField>
                </>
              )}
              <div className="qa-actions">
                <Button
                  variant="secondary"
                  disabled={index === 0}
                  aria-label={'Subir passo ' + (index + 1)}
                  onClick={() => move(index, -1)}
                >
                  Subir
                </Button>
                <Button
                  variant="secondary"
                  disabled={index === steps.length - 1}
                  aria-label={'Descer passo ' + (index + 1)}
                  onClick={() => move(index, 1)}
                >
                  Descer
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFocusKey(
                      steps[index + 1]?.key ?? steps[index - 1]?.key ?? 'add',
                    );
                    setSteps(
                      steps.filter((candidate) => candidate.key !== step.key),
                    );
                  }}
                >
                  Remover passo {index + 1}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <Button
        ref={addButton}
        variant="secondary"
        disabled={steps.length >= 100}
        onClick={() => {
          const key = crypto.randomUUID();
          setFocusKey(key);
          setSteps([...steps, { key }]);
        }}
      >
        Adicionar passo
      </Button>
    </section>
  );
}

function CaseFields({
  api,
  settings,
  scenario,
  after,
}: {
  api: string;
  settings: Settings;
  scenario?: TestCase;
  after: (response: unknown) => void;
}) {
  const [format, setFormat] = useState<CaseFormat>(
    scenario?.format ?? 'TRADITIONAL',
  );
  const [candidate, setCandidate] = useState<CaseFormat>();
  const [draftSteps, setDraftSteps] = useState<
    Partial<Record<CaseFormat, DraftStep[]>>
  >(() =>
    scenario
      ? {
          [scenario.format]: scenario.steps.map((step) => ({
            ...step,
            key: step.id,
          })),
        }
      : {},
  );
  const steps = draftSteps[format] ?? [];
  const switched = !!scenario && scenario.format !== format;
  const classifications = settings.classifications
    .filter(
      ({ code, active }) => active || code === scenario?.classificationCode,
    )
    .map(({ code, label, active }) => ({
      id: code,
      label:
        code === scenario?.classificationCode
          ? scenario.classificationLabel
          : label + (active ? '' : ' (inativa)'),
    }));
  const complexities = settings.complexities
    .filter(({ value, active }) => active || value === scenario?.complexity)
    .map(({ value, active }) => ({
      id: String(value),
      label: String(value) + (active ? '' : ' (inativa)'),
    }));

  return (
    <>
      <ActionForm
        method={scenario ? 'PATCH' : 'POST'}
        path={api + (scenario ? '/' + scenario.id : '')}
        label={scenario ? 'Salvar alterações' : 'Criar rascunho'}
        after={after}
        build={(form) => ({
          title: text(form, 'title'),
          description: text(form, 'description'),
          moduleId: text(form, 'moduleId') || null,
          priority: text(form, 'priority'),
          classificationCode: text(form, 'classificationCode'),
          complexity: Number(text(form, 'complexity')),
          preconditions: text(form, 'preconditions') || null,
          responsibleId: text(form, 'responsibleId') || null,
          testData: text(form, 'testData') || null,
          format,
          steps: steps.map(
            ({ id, action, expected, keyword, text: stepText }) => ({
              ...(id && !switched ? { id } : {}),
              ...(format === 'TRADITIONAL'
                ? {
                    action: action?.trim() ?? '',
                    expected: expected?.trim() ?? '',
                  }
                : {
                    keyword: keyword ?? undefined,
                    text: stepText?.trim() ?? '',
                  }),
            }),
          ),
          ...(scenario ? { expectedRevision: scenario.revision } : {}),
          ...(switched ? { confirmedFormatChange: true } : {}),
        })}
      >
        {scenario?.state === 'APPROVED' && (
          <p>
            Alterações relevantes retornam o cenário para Rascunho e exigem nova
            aprovação.
          </p>
        )}
        <Field
          name="title"
          label="Título"
          value={scenario?.title}
          maxLength={180}
          required
        />
        <Field
          name="description"
          label="Descrição"
          value={scenario?.description}
          maxLength={12000}
          required
          multiline
        />
        <details>
          <summary>Selecionar módulo (opcional)</summary>
          <ModuleField
            api={api.replace(/\/cases$/, '')}
            current={scenario?.moduleId}
          />
        </details>
        <FormField label="Formato" required>
          {(props) => (
            <Select
              {...props}
              value={format}
              onChange={(event) => {
                const next = event.target.value as CaseFormat;
                if (scenario || steps.length) setCandidate(next);
                else setFormat(next);
              }}
            >
              {caseFormats.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <Field
          name="classificationCode"
          label="Classificação"
          options={classifications}
          value={scenario?.classificationCode}
          required
        />
        <Field
          name="priority"
          label="Prioridade"
          options={casePriorities}
          value={scenario?.priority ?? 'MEDIUM'}
          required
        />
        <Field
          name="complexity"
          label="Complexidade"
          options={complexities}
          value={scenario?.complexity ?? 1}
          required
        />
        <Field
          name="preconditions"
          label="Pré-condições (opcional)"
          value={scenario?.preconditions ?? ''}
          maxLength={8000}
          multiline
        />
        <ResponsibleField api={api} value={scenario?.responsibleId} />
        <Field
          name="testData"
          label="Massa de teste textual (opcional)"
          value={scenario?.testData ?? ''}
          maxLength={8000}
          multiline
        />
        <StepsEditor
          format={format}
          steps={steps}
          setSteps={(next) => setDraftSteps({ ...draftSteps, [format]: next })}
        />
        {switched && (
          <p role="status">
            Novo formato selecionado. O histórico preservará os passos já salvos
            no formato anterior.
          </p>
        )}
      </ActionForm>
      <ConfirmationDialog
        open={candidate !== undefined}
        title="Trocar o formato do cenário?"
        message="Os passos não serão convertidos. O histórico preservará os passos já salvos. As alterações ainda não salvas ficam disponíveis até você salvar no novo formato ou sair desta edição."
        confirmLabel="Trocar formato"
        onCancel={() => setCandidate(undefined)}
        onConfirm={() => {
          if (candidate) setFormat(candidate);
          setCandidate(undefined);
        }}
      />
    </>
  );
}

export function CaseEditor({
  api,
  scenario,
  after,
}: {
  api: string;
  scenario?: TestCase;
  after: (response: unknown) => void;
}) {
  return (
    <Resource<Settings> path={api + '/settings'}>
      {(settings) => (
        <CaseFields
          api={api}
          settings={settings}
          scenario={scenario}
          after={after}
        />
      )}
    </Resource>
  );
}
