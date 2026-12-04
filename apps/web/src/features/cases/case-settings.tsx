'use client';

import { FormField } from '@/components/forms/fields';
import { Card, Checkbox, Input } from '@/components/ui/primitives';
import {
  ActionForm,
  Field,
  Resource,
  text,
} from '@/features/projects/resources';
import type { Settings } from './case-model';

export function CaseSettings({ api }: { api: string }) {
  return (
    <Resource<Settings> path={api + '/settings'}>
      {(settings, refresh) => (
        <>
          <p>
            As configurações valem para este projeto. Cenários históricos
            preservam os valores já registrados.
          </p>
          <h3>Classificações</h3>
          <ul className="qa-project-list">
            {settings.classifications.map(({ code, label, active }) => (
              <li key={code}>
                <Card heading={label} headingLevel={4}>
                  <p>{code}</p>
                  <ActionForm
                    key={label + ':' + active}
                    method="PUT"
                    path={
                      api +
                      '/settings/classifications/' +
                      encodeURIComponent(code)
                    }
                    label="Salvar classificação"
                    build={(form) => ({
                      label: text(form, 'label'),
                      active: form.has('active'),
                    })}
                    after={refresh}
                  >
                    <Field
                      name="label"
                      label={'Nome da classificação ' + code}
                      value={label}
                      maxLength={120}
                      required
                    />
                    <label>
                      <Checkbox name="active" defaultChecked={active} />{' '}
                      Classificação ativa
                    </label>
                  </ActionForm>
                </Card>
              </li>
            ))}
          </ul>
          <Card heading="Adicionar classificação" headingLevel={4}>
            <ActionForm
              key={settings.classifications.length}
              method="PUT"
              path={(form) =>
                api +
                '/settings/classifications/' +
                encodeURIComponent(text(form, 'code').toUpperCase())
              }
              label="Adicionar classificação"
              build={(form) => ({ label: text(form, 'label'), active: true })}
              after={refresh}
            >
              <FormField label="Código da nova classificação" required>
                {(props) => (
                  <Input
                    {...props}
                    name="code"
                    pattern={'[A-Za-z][A-Za-z0-9_\\-]{0,39}'}
                    maxLength={40}
                    onInput={({ currentTarget }) => {
                      const code = currentTarget.value.toUpperCase();
                      currentTarget.setCustomValidity(
                        settings.classifications.some(
                          (item) => item.code === code,
                        )
                          ? 'Este código já existe. Edite a classificação na lista.'
                          : '',
                      );
                    }}
                  />
                )}
              </FormField>
              <Field
                name="label"
                label="Nome da nova classificação"
                maxLength={120}
                required
              />
            </ActionForm>
          </Card>
          <h3>Complexidades</h3>
          <ul className="qa-project-list">
            {settings.complexities.map(({ value, active }) => (
              <li key={value}>
                <Card heading={String(value)} headingLevel={4}>
                  {value === 1 ? (
                    <p>Valor padrão, sempre ativo.</p>
                  ) : (
                    <ActionForm
                      key={String(active)}
                      method="PUT"
                      path={api + '/settings/complexities/' + value}
                      label="Salvar complexidade"
                      build={(form) => ({ active: form.has('active') })}
                      after={refresh}
                    >
                      <label>
                        <Checkbox name="active" defaultChecked={active} />{' '}
                        Complexidade ativa
                      </label>
                    </ActionForm>
                  )}
                </Card>
              </li>
            ))}
          </ul>
          <Card heading="Adicionar complexidade" headingLevel={4}>
            <ActionForm
              key={settings.complexities.length}
              method="PUT"
              path={(form) =>
                api + '/settings/complexities/' + Number(text(form, 'value'))
              }
              label="Adicionar complexidade"
              build={() => ({ active: true })}
              after={refresh}
            >
              <FormField label="Valor da nova complexidade" required>
                {(props) => (
                  <Input
                    {...props}
                    name="value"
                    type="number"
                    min={1}
                    max={32767}
                    onInput={({ currentTarget }) => {
                      currentTarget.setCustomValidity(
                        settings.complexities.some(
                          ({ value }) => value === currentTarget.valueAsNumber,
                        )
                          ? 'Este valor já existe. Edite a complexidade na lista.'
                          : '',
                      );
                    }}
                  />
                )}
              </FormField>
            </ActionForm>
          </Card>
        </>
      )}
    </Resource>
  );
}
