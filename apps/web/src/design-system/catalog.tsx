'use client';

import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import { ArrowUpRight, PanelLeft, Plus, SwatchBook } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { FormField } from '@/components/forms/fields';
import { EmptyState, StatusIndicator } from '@/components/feedback/states';
import { ConfirmationDialog, Dialog, Drawer } from '@/components/ui/overlays';
import {
  DataTable,
  FilterPanel,
  MetricCard,
  Pagination,
} from '@/components/data/table';
import {
  Breadcrumb,
  Header,
  ProjectNavigation,
  Sidebar,
  Tabs,
} from '@/components/navigation/navigation';
import { Showcase } from './showcase';
import { persistTheme, themes, type Theme } from './theme';

const fixtures = [
  ['QA-024', 'Conferir resumo do pedido', 'Checkout', 'Aprovado', 'Alta'],
  ['QA-023', 'Aplicar cupom de desconto', 'Checkout', 'Em revisão', 'Média'],
  ['QA-022', 'Filtrar produtos por categoria', 'Catálogo', 'Bloqueado', 'Alta'],
  ['QA-021', 'Editar dados do perfil', 'Conta', 'Aprovado', 'Baixa'],
  [
    'QA-020',
    'Atualizar quantidade no carrinho',
    'Checkout',
    'Rascunho',
    'Média',
  ],
  ['QA-019', 'Abrir detalhes do produto', 'Catálogo', 'Aprovado', 'Média'],
  [
    'QA-018',
    'Conferir mensagem de endereço',
    'Checkout',
    'Em revisão',
    'Baixa',
  ],
  ['QA-017', 'Pesquisar por código do item', 'Catálogo', 'Aprovado', 'Alta'],
  ['QA-016', 'Acessar histórico de pedidos', 'Conta', 'Rascunho', 'Média'],
] as const;
type Example = (typeof fixtures)[number];
type Overlay = 'form' | 'confirm-form' | 'confirm-action' | 'drawer';
const tone = {
  Aprovado: 'success',
  'Em revisão': 'warning',
  Bloqueado: 'error',
  Rascunho: 'info',
} as const;
const tabs = [
  { id: 'list', label: 'Cenários' },
  { id: 'components', label: 'Componentes e estados' },
] as const;
const initialFilters = { query: '', status: '', priority: '' };
const pageSize = 5;
const mobileQuery = '(max-width: 900px)';

function subscribeMobile(notify: () => void) {
  const query = matchMedia(mobileQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

function readMobile() {
  return matchMedia(mobileQuery).matches;
}
function readDesktop() {
  return false;
}

export function Catalog({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState(initialTheme);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobile = useSyncExternalStore(subscribeMobile, readMobile, readDesktop);
  const [context, setContext] = useState<'global' | 'project'>('project');
  const [tab, setTab] = useState('list');
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [overlay, setOverlay] = useState<Overlay>();
  const [selected, setSelected] = useState<Example>(fixtures[0]);
  const [name, setName] = useState('');
  const [feedback, setFeedback] = useState('');
  const origin = useRef<HTMLElement>(null);
  const sidebarToggle = useRef<HTMLButtonElement>(null);
  const projectScroll = useRef(0);
  const projectHeading = useRef<HTMLHeadingElement>(null);
  const sidebarId = useId();

  const results = fixtures.filter(([code, title, , status, priority]) => {
    const query = filters.query.toLocaleLowerCase('pt-BR').trim();
    return (
      (!query ||
        (code + ' ' + title).toLocaleLowerCase('pt-BR').includes(query)) &&
      (!filters.status || status === filters.status) &&
      (!filters.priority || priority === filters.priority)
    );
  });
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const offset = (page - 1) * pageSize;

  function chooseTheme(choice: Theme) {
    setTheme(choice);
    persistTheme(choice, document);
  }
  function toggleSidebar() {
    if (mobile) {
      setMobileOpen(!mobileOpen);
      if (!mobileOpen)
        requestAnimationFrame(() => {
          document
            .getElementById(sidebarId)
            ?.querySelector<HTMLButtonElement>('.ds-mobile-close')
            ?.focus();
        });
    } else setCollapsed(!collapsed);
  }
  function closeSidebar() {
    if (mobile) setMobileOpen(false);
    else setCollapsed(true);
    sidebarToggle.current?.focus();
  }
  function changeContext(next: 'global' | 'project', restoreFocus = false) {
    if (next === context) return;
    if (next === 'global') projectScroll.current = window.scrollY;
    setContext(next);
    requestAnimationFrame(() => {
      window.scrollTo(0, next === 'project' ? projectScroll.current : 0);
      if (restoreFocus) projectHeading.current?.focus({ preventScroll: true });
    });
  }
  function openOverlay(next: Overlay, trigger: HTMLElement) {
    origin.current = trigger;
    setFeedback('');
    setOverlay(next);
  }
  function closeOverlay() {
    setOverlay(undefined);
    requestAnimationFrame(() => origin.current?.focus());
  }
  function applyFilters() {
    setFilters(draftFilters);
    setPage(1);
  }
  function clearFilters() {
    setDraftFilters(initialFilters);
    setFilters(initialFilters);
    setPage(1);
  }
  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOverlay('confirm-form');
  }
  function confirmAction() {
    closeOverlay();
    setName('');
    setFeedback('Ação demonstrativa concluída. Nenhum registro foi salvo.');
  }

  return (
    <div className="ds-root" data-ds-theme={theme}>
      <a className="ds-skip" href="#ds-main">
        Ir para o conteúdo
      </a>
      <header className="ds-review">
        <div className="ds-row">
          <SwatchBook size={19} aria-hidden="true" />
          <div>
            <strong>Design System</strong>
            <small>Verde-petróleo · Dados fictícios</small>
          </div>
        </div>
        <div className="ds-theme" role="group" aria-label="Tema">
          {themes.map((choice) => (
            <button
              type="button"
              key={choice.value}
              aria-pressed={theme === choice.value}
              onClick={() => chooseTheme(choice.value)}
            >
              {choice.label}
            </button>
          ))}
        </div>
      </header>
      <div
        className="ds-shell"
        data-collapsed={collapsed}
        data-mobile-open={mobileOpen}
      >
        <Sidebar
          id={sidebarId}
          onClose={closeSidebar}
          onEscape={closeSidebar}
          sectionLabel="Demonstração"
          activeLabel="Cenários"
        >
          <ProjectNavigation
            context={context}
            onChange={changeContext}
            globalLabel="Visão geral"
            projectLabel="Projeto Aurora"
          />
        </Sidebar>
        <main id="ds-main" tabIndex={-1}>
          <Header
            navigation={
              <button
                ref={sidebarToggle}
                type="button"
                className="ds-sidebar-toggle"
                aria-label="Alternar barra lateral"
                aria-expanded={mobile ? mobileOpen : !collapsed}
                aria-controls={sidebarId}
                onClick={toggleSidebar}
              >
                <PanelLeft size={18} aria-hidden="true" />
              </button>
            }
            breadcrumb={
              <Breadcrumb
                items={
                  context === 'project'
                    ? [
                        { id: 'projects', label: 'Projetos' },
                        { id: 'aurora', label: 'Aurora' },
                        { id: 'cases', label: 'Cenários' },
                      ]
                    : [{ id: 'global', label: 'Visão geral' }]
                }
              />
            }
            actions={
              <span className="ds-demo-label">Ambiente demonstrativo</span>
            }
          />
          <div className="ds-wrap">
            {context === 'global' ? (
              <Card>
                <h1 className="ds-title">Visão geral</h1>
                <p>Contexto global demonstrativo.</p>
                <Button onClick={() => changeContext('project', true)}>
                  Voltar ao projeto
                </Button>
              </Card>
            ) : (
              <>
                <div className="ds-title-row">
                  <div>
                    <h1 className="ds-title" ref={projectHeading} tabIndex={-1}>
                      Cenários de teste
                    </h1>
                    <p>Projeto Aurora · Visão geral da coleção de exemplo.</p>
                  </div>
                  <Button
                    variant="primary"
                    onClick={(event) =>
                      openOverlay('form', event.currentTarget)
                    }
                  >
                    <Plus size={16} aria-hidden="true" /> Novo cenário
                  </Button>
                </div>
                <section
                  className="ds-metrics"
                  aria-label="Indicadores fictícios"
                >
                  <MetricCard
                    label="Cenários"
                    value={24}
                    description="Na coleção de exemplo"
                  />
                  <MetricCard
                    label="Aprovados"
                    value={17}
                    description="Retorno fictício de execução"
                  />
                  <MetricCard
                    label="Em revisão"
                    value={5}
                    description="Aguardando revisão fictícia"
                  />
                  <MetricCard
                    label="Bloqueados"
                    value={2}
                    description="Pendências de exemplo"
                  />
                </section>
                <Tabs items={tabs} value={tab} onChange={setTab}>
                  {tab === 'list' ? (
                    <section
                      id="ds-collection"
                      className="ds-collection"
                      aria-labelledby="ds-collection-title"
                    >
                      <div className="ds-collection-head">
                        <div>
                          <h2 id="ds-collection-title">Coleção de cenários</h2>
                          <p>
                            Filtre os exemplos por nome, situação ou prioridade.
                          </p>
                        </div>
                        <Button
                          onClick={(event) => {
                            setSelected(fixtures[0]);
                            openOverlay('drawer', event.currentTarget);
                          }}
                        >
                          <PanelLeft size={15} aria-hidden="true" /> Painel
                          lateral
                        </Button>
                      </div>
                      <FilterPanel
                        title="Filtros de cenário"
                        onApply={applyFilters}
                        onClear={clearFilters}
                        applyLabel="Aplicar filtros"
                        clearLabel="Limpar filtros"
                      >
                        <Input
                          type="search"
                          aria-label="Buscar por nome ou código"
                          placeholder="Buscar por nome ou código"
                          value={draftFilters.query}
                          onChange={(event) =>
                            setDraftFilters({
                              ...draftFilters,
                              query: event.currentTarget.value,
                            })
                          }
                        />
                        <Select
                          aria-label="Situação"
                          value={draftFilters.status}
                          onChange={(event) =>
                            setDraftFilters({
                              ...draftFilters,
                              status: event.currentTarget.value,
                            })
                          }
                        >
                          <option value="">Todas as situações</option>
                          <option>Aprovado</option>
                          <option>Em revisão</option>
                          <option>Bloqueado</option>
                          <option>Rascunho</option>
                        </Select>
                        <Select
                          aria-label="Prioridade"
                          value={draftFilters.priority}
                          onChange={(event) =>
                            setDraftFilters({
                              ...draftFilters,
                              priority: event.currentTarget.value,
                            })
                          }
                        >
                          <option value="">Todas as prioridades</option>
                          <option>Alta</option>
                          <option>Média</option>
                          <option>Baixa</option>
                        </Select>
                      </FilterPanel>
                      <DataTable<Example>
                        caption="Cenários fictícios"
                        rows={results.slice(offset, offset + pageSize)}
                        rowKey={(row) => row[0]}
                        emptyState={
                          <EmptyState
                            title="Nenhum cenário encontrado"
                            description="Experimente alterar a busca ou os filtros."
                            kind="filtered"
                          />
                        }
                        columns={[
                          {
                            id: 'code',
                            header: 'Código',
                            cell: (row) => row[0],
                          },
                          {
                            id: 'title',
                            header: 'Cenário',
                            isRowHeader: true,
                            cell: (row) => row[1],
                          },
                          { id: 'area', header: 'Área', cell: (row) => row[2] },
                          {
                            id: 'status',
                            header: 'Situação',
                            cell: (row) => (
                              <StatusIndicator tone={tone[row[3]]}>
                                {row[3]}
                              </StatusIndicator>
                            ),
                          },
                          {
                            id: 'priority',
                            header: 'Prioridade',
                            cell: (row) => row[4],
                          },
                          {
                            id: 'detail',
                            header: 'Detalhes',
                            cell: (row) => (
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={'Ver ' + row[0]}
                                onClick={(event) => {
                                  setSelected(row);
                                  openOverlay('drawer', event.currentTarget);
                                }}
                              >
                                <ArrowUpRight size={16} aria-hidden="true" />
                              </Button>
                            ),
                          },
                        ]}
                      />
                      <div className="ds-table-foot">
                        <span role="status">
                          {results.length
                            ? offset +
                              1 +
                              '–' +
                              Math.min(offset + pageSize, results.length) +
                              ' de ' +
                              results.length
                            : '0'}{' '}
                          exemplos
                        </span>
                        <Pagination
                          page={page}
                          pageCount={pages}
                          onChange={setPage}
                          variant="simple"
                        />
                      </div>
                    </section>
                  ) : (
                    <Showcase onOpen={openOverlay} />
                  )}
                </Tabs>
              </>
            )}
          </div>
        </main>
      </div>
      <Dialog
        open={overlay === 'form'}
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        title="Novo cenário"
        description="Cadastro demonstrativo"
        footer={
          <>
            <Button onClick={closeOverlay}>Cancelar</Button>
            <Button variant="primary" type="submit" form="ds-example-form">
              Revisar cadastro
            </Button>
          </>
        }
      >
        <form
          id="ds-example-form"
          className="ds-example-form"
          onSubmit={submitForm}
        >
          <FormField label="Nome do cenário" required>
            {(props) => (
              <Input
                {...props}
                required
                placeholder="Ex.: Conferir resumo do pedido"
                value={name}
                onChange={(event) => setName(event.currentTarget.value)}
              />
            )}
          </FormField>
          <div className="ds-field-pair">
            <FormField label="Área">
              {(props) => (
                <Select {...props}>
                  <option>Checkout</option>
                  <option>Catálogo</option>
                  <option>Conta</option>
                </Select>
              )}
            </FormField>
            <FormField label="Prioridade">
              {(props) => (
                <Select {...props}>
                  <option>Média</option>
                  <option>Alta</option>
                  <option>Baixa</option>
                </Select>
              )}
            </FormField>
          </div>
          <FormField label="Descrição">
            {(props) => (
              <Textarea
                {...props}
                rows={3}
                placeholder="Adicione uma descrição de exemplo"
              />
            )}
          </FormField>
        </form>
      </Dialog>
      <ConfirmationDialog
        open={overlay === 'confirm-form' || overlay === 'confirm-action'}
        title="Confirmar ação"
        message="A confirmação demonstra o retorno visual. Nenhum registro será salvo."
        confirmLabel="Confirmar"
        cancelLabel={overlay === 'confirm-form' ? 'Voltar' : 'Cancelar'}
        tone={overlay === 'confirm-action' ? 'danger' : 'default'}
        onConfirm={confirmAction}
        onCancel={() => {
          if (overlay === 'confirm-form') setOverlay('form');
          else closeOverlay();
        }}
      />
      <Drawer
        open={overlay === 'drawer'}
        onOpenChange={(open) => {
          if (!open) closeOverlay();
        }}
        title="Detalhes do cenário"
        description={selected[0] + ' · Demonstrativo'}
        footer={<Button onClick={closeOverlay}>Fechar painel</Button>}
      >
        <h3>{selected[1]}</h3>
        <dl className="ds-details">
          {[
            ['Área', selected[2]],
            ['Prioridade', selected[4]],
            ['Situação', selected[3]],
            ['Projeto', 'Aurora'],
          ].map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>Registro fictício para comparar a apresentação do painel.</p>
      </Drawer>
      <div className={feedback ? 'ds-demo-toast' : 'ds-sr-only'} role="status">
        {feedback}
      </div>
    </div>
  );
}
