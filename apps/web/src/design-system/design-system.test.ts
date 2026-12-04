import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button, Input, Separator } from '../components/ui/primitives';
import { FormField } from '../components/forms/fields';
import { StatusIndicator } from '../components/feedback/states';
import { readTheme, themeCookie } from './theme';

describe('preferência de tema', () => {
  it.each(['light', 'dark'] as const)('preserva a preferência %s', (value) => {
    expect(readTheme(value)).toBe(value);
  });

  it.each([undefined, 'system', '', 'dark; Path=/'])(
    'usa sistema para %s',
    (value) => {
      expect(readTheme(value)).toBe('system');
      expect(themeCookie).toBe('qa_ds_theme');
    },
  );
});

describe('semântica renderizada', () => {
  it('expõe o estado ocupado sem perder o rótulo do botão', () => {
    const html = renderToStaticMarkup(
      createElement(Button, { busy: true }, 'Salvar'),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('Salvar');
  });

  it('relaciona campo inválido, rótulo, ajuda e erro', () => {
    const html = renderToStaticMarkup(
      createElement(FormField, {
        id: 'exemplo',
        label: 'Nome',
        description: 'Use um valor fictício.',
        error: 'Preencha o nome.',
        required: true,
        children: (props) => createElement(Input, props),
      }),
    );
    expect(html).toContain('for="exemplo"');
    expect(html).toContain('aria-describedby="exemplo-help exemplo-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('required=""');
    expect(html).toContain('aria-live="polite"');
  });

  it('mantém status textual mesmo com tom semântico e separador decorativo', () => {
    const status = renderToStaticMarkup(
      createElement(StatusIndicator, { tone: 'error', children: 'Bloqueado' }),
    );
    expect(status).toContain('Bloqueado');
    expect(renderToStaticMarkup(createElement(Separator))).toContain(
      'aria-hidden="true"',
    );
  });
});
