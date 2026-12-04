'use client';

import {
  CheckCircle2,
  CircleX,
  Info,
  Layers3,
  TriangleAlert,
} from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Icon,
  Input,
  Link,
  Radio,
  Select,
  Separator,
  Textarea,
} from '@/components/ui/primitives';
import { FormField, Label, ValidationMessage } from '@/components/forms/fields';
import { MetricCard } from '@/components/data/table';
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
  Skeleton,
  Spinner,
  StatusIndicator,
} from '@/components/feedback/states';
import { componentGuide } from './guide';

export function Showcase({
  onOpen,
}: {
  onOpen: (
    kind: 'form' | 'confirm-action' | 'drawer',
    trigger: HTMLElement,
  ) => void;
}) {
  const [retryState, setRetryState] = useState<'failed' | 'busy' | 'done'>(
    'failed',
  );
  const recovered = useRef<HTMLDivElement>(null);
  const retryArea = useRef<HTMLDivElement>(null);
  const moveRecoveryFocus = useRef(false);
  const [selection, setSelection] = useState<boolean | 'mixed'>('mixed');
  useEffect(() => {
    if (retryState === 'done' && moveRecoveryFocus.current)
      recovered.current?.focus();
    if (retryState !== 'busy') return;
    const timeout = window.setTimeout(() => {
      moveRecoveryFocus.current =
        retryArea.current?.contains(document.activeElement) ?? false;
      setRetryState('done');
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [retryState]);
  function open(kind: 'form' | 'confirm-action' | 'drawer') {
    return (event: MouseEvent<HTMLButtonElement>) =>
      onOpen(kind, event.currentTarget);
  }
  return (
    <div className="ds-showcase">
      <section className="ds-samples" aria-label="Amostras de componentes">
        <Card heading="Botões e sobreposições">
          <div className="ds-sample-row">
            <Button variant="primary" onClick={open('form')}>
              Primário
            </Button>
            <Button variant="secondary" onClick={open('drawer')}>
              Secundário
            </Button>
            <Button variant="ghost" onClick={open('form')}>
              Discreto
            </Button>
            <Button variant="danger" onClick={open('confirm-action')}>
              Destrutivo
            </Button>
            <Button disabled>Desabilitado</Button>
            <Button busy>Salvando…</Button>
          </div>
          <p className="ds-muted">Tamanhos</p>
          <div className="ds-sample-row">
            <Button size="sm" onClick={open('form')}>
              Pequeno
            </Button>
            <Button size="md" onClick={open('form')}>
              Médio
            </Button>
            <Button size="lg" onClick={open('form')}>
              Grande
            </Button>
          </div>
        </Card>
        <Card heading="Feedback">
          <div className="ds-stack">
            <Alert tone="success" title="Sucesso">
              Exemplo pronto para revisão.
            </Alert>
            <Alert tone="error" title="Erro">
              Não foi possível carregar este exemplo.
            </Alert>
            <Alert tone="warning" title="Aviso">
              Uma informação precisa de revisão.
            </Alert>
            <Alert tone="info" title="Informação">
              Os dados desta tela são fictícios.
            </Alert>
          </div>
        </Card>
        <Card heading="Campos e validação">
          <div className="ds-stack">
            <FormField
              label="Nome de exemplo"
              description="Use um nome fictício."
              error="Informe um nome para continuar."
              required
            >
              {(props) => <Input {...props} invalid required />}
            </FormField>
            <FormField label="Observação">
              {(props) => (
                <Textarea
                  {...props}
                  rows={2}
                  placeholder="Observação de exemplo"
                />
              )}
            </FormField>
            <FormField label="Área demonstrativa">
              {(props) => (
                <Select {...props}>
                  <option>Checkout</option>
                  <option>Catálogo</option>
                </Select>
              )}
            </FormField>
            <Separator />
            <div className="ds-sample-row">
              <Checkbox id="ds-sample-checkbox" defaultChecked />
              <Label htmlFor="ds-sample-checkbox">Incluir exemplo</Label>
            </div>
            <div className="ds-sample-row">
              <Checkbox
                id="ds-sample-mixed"
                indeterminate={selection === 'mixed'}
                checked={selection === true}
                onChange={(event) => setSelection(event.currentTarget.checked)}
              />
              <Label htmlFor="ds-sample-mixed">Seleção parcial</Label>
            </div>
            <fieldset className="ds-radio-group">
              <legend>Apresentação de exemplo</legend>
              <div className="ds-sample-row">
                <Radio
                  id="ds-density-default"
                  name="density-demo"
                  defaultChecked
                />
                <Label htmlFor="ds-density-default">Com texto</Label>
              </div>
              <div className="ds-sample-row">
                <Radio id="ds-density-compact" name="density-demo" />
                <Label htmlFor="ds-density-compact">Com ícone</Label>
              </div>
            </fieldset>
            <ValidationMessage id="ds-example-help" tone="help">
              Este grupo demonstra edição local.
            </ValidationMessage>
          </div>
        </Card>
        <Card heading="Sem dados e carregamento">
          <EmptyState
            title="Nenhum cenário encontrado"
            description="Estado sem resultados em um conjunto fictício."
            kind="filtered"
          />
          <Separator />
          <LoadingState label="Carregando cenários…" />
          <div aria-hidden="true">
            <Skeleton className="ds-skeleton-line" />
            <Skeleton className="ds-skeleton-line ds-skeleton-short" />
          </div>
          <div className="ds-sample-row">
            <Spinner label="Aguardando exemplo" />
            <span>Aguardando exemplo</span>
          </div>
        </Card>
        <Card heading="Identificação e recuperação">
          <div className="ds-sample-row">
            <Icon icon={Layers3} label="Plataforma QA" />
            <Badge tone="success" icon={CheckCircle2}>
              Aprovado
            </Badge>
            <StatusIndicator tone="warning" icon={TriangleAlert}>
              Em revisão
            </StatusIndicator>
            <Badge tone="error" icon={CircleX}>
              Bloqueado
            </Badge>
            <Badge tone="info" icon={Info}>
              Rascunho
            </Badge>
            <Link href="#ds-component-guide">Guia de componentes</Link>
          </div>
          <Separator />
          {retryState === 'done' ? (
            <div
              ref={recovered}
              role="group"
              tabIndex={-1}
              aria-label="Retentativa demonstrada"
            >
              <Alert
                tone="success"
                title="Retentativa demonstrada"
                live="polite"
              >
                A ação foi concluída nesta amostra.
              </Alert>
            </div>
          ) : (
            <div ref={retryArea}>
              <ErrorState
                title="Exemplo indisponível"
                description="Demonstração de recuperação após uma falha."
                onRetry={() => setRetryState('busy')}
                busy={retryState === 'busy'}
                retryLabel="Tentar novamente"
              />
            </div>
          )}
        </Card>
        <Card heading="Indicador demonstrativo">
          <div className="ds-field-pair">
            <MetricCard label="Duração de exemplo" value={12} unit="min" />
            <MetricCard label="Duração sem dados" fallback="Indisponível" />
          </div>
        </Card>
      </section>
      <section
        id="ds-component-guide"
        className="ds-guide"
        aria-labelledby="ds-guide-heading"
      >
        <h2 id="ds-guide-heading">Guia de componentes autorizados</h2>
        <p className="ds-muted">
          Os 33 componentes usam exemplos fictícios. Abra um item para consultar
          propriedades e recomendações.
        </p>
        <div className="ds-guide-grid">
          {componentGuide.map((item) => (
            <details key={item.id}>
              <summary>
                <strong>{item.name}</strong> <span>{item.id}</span>
              </summary>
              <p>{item.purpose}</p>
              <dl>
                <div>
                  <dt>Propriedades</dt>
                  <dd>{item.props}</dd>
                </div>
                <div>
                  <dt>Variantes, tamanhos e estados aplicáveis</dt>
                  <dd>{item.variants}</dd>
                </div>
                <div>
                  <dt>Acessibilidade</dt>
                  <dd>{item.access}</dd>
                </div>
              </dl>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
