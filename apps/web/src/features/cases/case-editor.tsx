'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { FormField } from '@/components/forms/fields';
import { ConfirmationDialog } from '@/components/ui/overlays';
import {
  Button,
  Checkbox,
  Input,
  Link,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { mutate } from '@/features/identity/api';
import { Feedback, useAction } from '@/features/identity/common';
import { ModuleField } from '@/features/projects/project-requirements';
import {
  ActionForm,
  Field,
  Listing,
  Resource,
  text,
  type Option,
  type Value,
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
import './case-editor.css';

type DraftStep = Omit<TestStep, 'id' | 'position'> & {
  id?: string;
  key: string;
};

type ContextualCase = { path: string; revision: string };
type RequirementOption = { id: string; code: string; title: string };

function CaseRequirementPicker({ projectApi }: { projectApi: string }) {
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState<RequirementOption[]>([]);
  const [open, setOpen] = useState(false);

  return (
    <details
      className="qa-case-support"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>Requisitos vinculados ({selected.length})</summary>
      {selected.map(({ id }) => (
        <input key={id} type="hidden" name="requirementIds" value={id} />
      ))}
      {open && (
        <div className="qa-stack">
          <div className="qa-actions qa-case-requirement-search">
            <FormField label="Pesquisar requisito">
              {(props) => (
                <Input
                  {...props}
                  type="search"
                  maxLength={120}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      setTerm(search.trim());
                    }
                  }}
                />
              )}
            </FormField>
            <Button variant="secondary" onClick={() => setTerm(search.trim())}>
              Buscar requisitos
            </Button>
          </div>
          {selected.length > 0 && (
            <ul
              className="qa-case-requirements-selected"
              aria-label="Requisitos selecionados"
            >
              {selected.map(({ id, code, title }) => (
                <li key={id}>
                  <span>
                    {code} · {title}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={'Remover requisito ' + code}
                    onClick={() =>
                      setSelected((current) =>
                        current.filter((item) => item.id !== id),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" size={16} />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {selected.length >= 100 && (
            <p className="qa-support">Limite de 100 requisitos atingido.</p>
          )}
          <Listing<RequirementOption>
            path={projectApi + '/requirements'}
            filters={{ s: term, state: 'ACTIVE' }}
          >
            {(rows) =>
              rows.length ? (
                <ul className="qa-case-requirements-options">
                  {rows.map((option) => {
                    const checked = selected.some(({ id }) => id === option.id);
                    return (
                      <li key={option.id}>
                        <label className="qa-choice-label">
                          <Checkbox
                            checked={checked}
                            disabled={!checked && selected.length >= 100}
                            onChange={(event) => {
                              const next = event.target.checked;
                              setSelected((current) =>
                                next
                                  ? [...current, option]
                                  : current.filter(
                                      ({ id }) => id !== option.id,
                                    ),
                              );
                            }}
                          />
                          <span>
                            {option.code} · {option.title}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>Nenhum requisito ativo encontrado.</p>
              )
            }
          </Listing>
        </div>
      )}
    </details>
  );
}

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
  const rowHeaders = useRef(new Map<string, HTMLTableCellElement>());
  const addButton = useRef<HTMLButtonElement>(null);
  const traditional = format === 'TRADITIONAL';

  useEffect(() => {
    if (focusKey === 'add') addButton.current?.focus();
    else if (focusKey) rowHeaders.current.get(focusKey)?.focus();
  }, [focusKey, steps]);

  function update(key: string, changes: Partial<DraftStep>) {
    setFocusKey(undefined);
    setSteps(
      steps.map((step) => (step.key === key ? { ...step, ...changes } : step)),
    );
  }

  function move(index: number, direction: number) {
    const target = index + direction;
    const reordered = [...steps];
    const step = reordered[index];
    if (!step || target < 0 || target >= reordered.length) return;
    reordered.splice(index, 1);
    reordered.splice(target, 0, step);
    setFocusKey(step.key);
    setSteps(reordered);
  }

  function remove(index: number) {
    setFocusKey(steps[index + 1]?.key ?? steps[index - 1]?.key ?? 'add');
    setSteps(steps.filter((_, position) => position !== index));
  }

  return (
    <section className="qa-case-steps" aria-label="Editor de passos">
      <div>
        <h3>Passos de teste</h3>
        <p className="qa-support">Complete os passos antes de aprovar.</p>
      </div>
      {steps.length > 0 && (
        <table
          className="qa-case-steps-table"
          role="table"
          aria-label="Passos em ordem"
        >
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                Passo
              </th>
              <th scope="col" role="columnheader">
                {traditional ? 'Ação' : 'Palavra-chave'}
              </th>
              <th scope="col" role="columnheader">
                {traditional ? 'Resultado esperado' : 'Instrução BDD'}
              </th>
              <th scope="col" role="columnheader">
                Organizar
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {steps.map((step, index) => (
              <tr key={step.key} role="row">
                <th
                  role="rowheader"
                  scope="row"
                  tabIndex={-1}
                  aria-label={'Passo ' + (index + 1)}
                  ref={(element) => {
                    if (element) rowHeaders.current.set(step.key, element);
                    else rowHeaders.current.delete(step.key);
                  }}
                >
                  <span className="qa-case-mobile-step">Passo </span>
                  {index + 1}
                </th>
                <td role="cell">
                  {traditional ? (
                    <FormField label={'Ação do passo ' + (index + 1)}>
                      {(props) => (
                        <Textarea
                          {...props}
                          rows={2}
                          maxLength={4000}
                          value={step.action ?? ''}
                          onChange={(event) =>
                            update(step.key, { action: event.target.value })
                          }
                        />
                      )}
                    </FormField>
                  ) : (
                    <FormField label={'Palavra-chave do passo ' + (index + 1)}>
                      {(props) => (
                        <Select
                          {...props}
                          value={step.keyword ?? ''}
                          onChange={(event) =>
                            update(step.key, {
                              keyword:
                                (event.target.value as CaseKeyword) ||
                                undefined,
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
                  )}
                </td>
                <td role="cell">
                  <FormField
                    label={
                      (traditional
                        ? 'Resultado esperado do passo '
                        : 'Texto do passo ') +
                      (index + 1)
                    }
                  >
                    {(props) => (
                      <Textarea
                        {...props}
                        rows={2}
                        maxLength={4000}
                        value={(traditional ? step.expected : step.text) ?? ''}
                        onChange={(event) =>
                          update(
                            step.key,
                            traditional
                              ? { expected: event.target.value }
                              : { text: event.target.value },
                          )
                        }
                      />
                    )}
                  </FormField>
                </td>
                <td role="cell" className="qa-case-step-actions">
                  <div className="qa-actions">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={index === 0}
                      aria-label={'Subir passo ' + (index + 1)}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp size={16} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={index === steps.length - 1}
                      aria-label={'Descer passo ' + (index + 1)}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown size={16} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={'Remover passo ' + (index + 1)}
                      onClick={() => remove(index)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {steps.length === 0 && (
        <p className="qa-case-steps-empty">Nenhum passo registrado.</p>
      )}
      <Button
        ref={addButton}
        variant="secondary"
        disabled={steps.length >= 100}
        className="qa-case-add-step"
        onClick={() => {
          const key = crypto.randomUUID();
          setFocusKey(key);
          setSteps([...steps, { key }]);
        }}
      >
        <Plus size={16} aria-hidden="true" /> Adicionar passo
      </Button>
    </section>
  );
}

function ContextualCaseForm({
  target,
  cancel,
  after,
  build,
  children,
}: {
  target: ContextualCase | { path: string };
  cancel: string;
  after: (response: unknown) => void;
  build: (form: FormData) => Value;
  children: ReactNode;
}) {
  const action = useAction();
  const request = useRef<string>(undefined);
  const [approval, setApproval] = useState(false);
  const creating = 'revision' in target;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const approve =
      (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') ===
      'approve';
    const form = new FormData(event.currentTarget);
    let response: unknown;
    const saved = await action.run(async () => {
      setApproval(approve);
      if (creating) {
        request.current ??= crypto.randomUUID();
        response = await mutate('POST', target.path, {
          expectedRevision: target.revision,
          requestId: request.current,
          approve,
          scenario: build(form),
          requirementIds: form.getAll('requirementIds').map(String).sort(),
        });
        return 'Cenário criado e associado à suíte.';
      }
      response = await mutate('PATCH', target.path, {
        ...build(form),
        approve,
      });
      return 'Cenário atualizado.';
    });
    if (saved) after(response);
  }

  return (
    <form className="qa-form qa-case-context-editor" onSubmit={submit}>
      <fieldset className="qa-case-fields" disabled={action.busy}>
        {children}
      </fieldset>
      <Feedback feedback={action.feedback} />
      <div className="qa-actions qa-editor-actions qa-case-editor-actions">
        <Link href={cancel}>Cancelar</Link>
        <Button
          type="submit"
          value="draft"
          variant="secondary"
          busy={action.busy && !approval}
          disabled={action.busy}
        >
          {creating ? 'Salvar rascunho' : 'Salvar alterações'}
        </Button>
        <Button
          type="submit"
          value="approve"
          busy={action.busy && approval}
          disabled={action.busy}
        >
          Salvar e aprovar
        </Button>
      </div>
    </form>
  );
}

function CaseFields({
  api,
  settings,
  scenario,
  contextual,
  contextualEdit,
  cancel,
  after,
}: {
  api: string;
  settings: Settings;
  scenario?: TestCase;
  contextual?: ContextualCase;
  contextualEdit?: boolean;
  cancel: string;
  after: (response: unknown) => void;
}) {
  const [format, setFormat] = useState<CaseFormat>(
    scenario?.format ?? 'TRADITIONAL',
  );
  const [candidate, setCandidate] = useState<CaseFormat>();
  const [draftSteps, setDraftSteps] = useState<
    Partial<Record<CaseFormat, DraftStep[]>>
  >(() => {
    if (scenario) {
      return {
        [scenario.format]: scenario.steps.map((step) => ({
          ...step,
          key: step.id,
        })),
      };
    }
    return contextual ? { TRADITIONAL: [{ key: 'initial' }] } : {};
  });
  const steps = draftSteps[format] ?? [];
  const switched = !!scenario && scenario.format !== format;
  const projectApi = api.replace(/\/cases$/, '');
  const contextualTarget = scenario
    ? contextualEdit
      ? { path: api + '/' + scenario.id }
      : undefined
    : contextual;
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

  function build(form: FormData) {
    return {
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
      steps: steps.map(({ id, action, expected, keyword, text: stepText }) => ({
        ...(id && !switched ? { id } : {}),
        ...(format === 'TRADITIONAL'
          ? { action: action?.trim() ?? '', expected: expected?.trim() ?? '' }
          : { keyword: keyword ?? undefined, text: stepText?.trim() ?? '' }),
      })),
      ...(scenario ? { expectedRevision: scenario.revision } : {}),
      ...(switched ? { confirmedFormatChange: true } : {}),
    };
  }

  const fields = (
    <div className="qa-case-fields">
      {scenario?.state === 'APPROVED' && (
        <p className="qa-support">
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
      <div className="qa-case-identification">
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
        <FormField label="Formato" required>
          {(props) => (
            <Select
              {...props}
              value={format}
              onChange={(event) => {
                const next = event.target.value as CaseFormat;
                if (
                  scenario ||
                  steps.some(
                    ({ action, expected, keyword, text: instruction }) =>
                      action || expected || keyword || instruction,
                  )
                )
                  setCandidate(next);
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
      </div>
      <div className="qa-case-description">
        <FormField label="Descrição" required>
          {(props) => (
            <Textarea
              {...props}
              name="description"
              defaultValue={scenario?.description}
              maxLength={12000}
              rows={2}
            />
          )}
        </FormField>
      </div>
      <StepsEditor
        format={format}
        steps={steps}
        setSteps={(next) => setDraftSteps({ ...draftSteps, [format]: next })}
      />
      {switched && (
        <p role="status" className="qa-support">
          Novo formato selecionado. O histórico preservará os passos já salvos
          no formato anterior.
        </p>
      )}
      <details className="qa-case-support">
        <summary>Pré-condições e massa de teste</summary>
        <div className="qa-stack">
          <p className="qa-support">
            Use dados fictícios e evite registrar credenciais.
          </p>
          <div className="qa-form-columns">
            <Field
              name="preconditions"
              label="Pré-condições (opcional)"
              value={scenario?.preconditions ?? ''}
              maxLength={8000}
              multiline
            />
            <Field
              name="testData"
              label="Massa de teste textual (opcional)"
              value={scenario?.testData ?? ''}
              maxLength={8000}
              multiline
            />
          </div>
        </div>
      </details>
      <details className="qa-case-support">
        <summary>Módulo e responsabilidade</summary>
        <div className="qa-stack">
          <details>
            <summary>Selecionar módulo (opcional)</summary>
            <ModuleField api={projectApi} current={scenario?.moduleId} />
          </details>
          <ResponsibleField api={api} value={scenario?.responsibleId} />
        </div>
      </details>
      {contextual && !scenario && (
        <CaseRequirementPicker projectApi={projectApi} />
      )}
    </div>
  );

  return (
    <>
      {contextualTarget ? (
        <ContextualCaseForm
          target={contextualTarget}
          cancel={cancel}
          after={after}
          build={build}
        >
          {fields}
        </ContextualCaseForm>
      ) : (
        <div className="qa-case-page-editor">
          <ActionForm
            editor
            method={scenario ? 'PATCH' : 'POST'}
            path={api + (scenario ? '/' + scenario.id : '')}
            label={scenario ? 'Salvar alterações' : 'Criar rascunho'}
            after={after}
            cancel={cancel}
            build={build}
          >
            {fields}
          </ActionForm>
        </div>
      )}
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
  contextual,
  contextualEdit,
  cancel,
  after,
}: {
  api: string;
  scenario?: TestCase;
  contextual?: ContextualCase;
  contextualEdit?: boolean;
  cancel: string;
  after: (response: unknown) => void;
}) {
  return (
    <Resource<Settings> path={api + '/settings'}>
      {(settings) => (
        <CaseFields
          api={api}
          settings={settings}
          scenario={scenario}
          contextual={contextual}
          contextualEdit={contextualEdit}
          after={after}
          cancel={cancel}
        />
      )}
    </Resource>
  );
}
