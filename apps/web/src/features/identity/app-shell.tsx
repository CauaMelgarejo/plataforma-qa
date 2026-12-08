'use client';

import {
  ChevronDown,
  ClipboardCheck,
  ListChecks,
  Folders,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserRound,
  Users,
  Monitor,
  Palette,
  X,
  type LucideIcon,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Breadcrumb, Header } from '@/components/navigation/navigation';
import { Button, Link } from '@/components/ui/primitives';
import { get } from './api';
import { ActiveExecutionClock } from './active-execution';
import { ThemeSelector } from './theme-provider';
import { access, type Identity, type Page } from './types';

export type ShellProject = {
  id: string;
  name: string;
  capabilities: string[];
  back: string;
};

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  activate?: () => void;
};

const administration = [
  {
    href: '/administracao/usuarios',
    label: 'Usuários',
    icon: UserRound,
    access: access.users,
  },
  {
    href: '/administracao/equipes',
    label: 'Equipes',
    icon: Users,
    access: access.teams,
  },
  {
    href: '/administracao/convites',
    label: 'Convites',
    icon: Mail,
    access: access.invitations,
  },
];

export const projectSections = [
  { segment: '', label: 'Visão geral', capability: 'prj.read' },
  { segment: 'modulos', label: 'Módulos', capability: 'prj.read' },
  {
    segment: 'requisitos',
    label: 'Requisitos',
    capability: 'prj.requirements.read',
  },
  {
    segment: 'rastreabilidade',
    label: 'Rastreabilidade',
    capability: 'prj.traceability.read',
  },
] as const;

export const projectSettingsPermissions = [
  'prj.update',
  'prj.depth.update',
  'prj.owner.transfer',
  'prj.archive',
  'prj.reactivate',
  'prj.recover',
] as const;

const preferences = [
  { href: '/conta/senha', label: 'Minha conta', icon: Settings },
  { href: '/conta/sessoes', label: 'Minhas sessões', icon: Monitor },
];

const sidebarKey = 'qa.sidebar.collapsed';
function subscribe(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener(sidebarKey, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(sidebarKey, listener);
  };
}

function readCollapsed() {
  try {
    return localStorage.getItem(sidebarKey) === 'true';
  } catch {
    return false;
  }
}

function saveCollapsed(value: boolean) {
  try {
    localStorage.setItem(sidebarKey, String(value));
  } catch {
    /* Storage can be unavailable. */
  }
  window.dispatchEvent(new Event(sidebarKey));
}

function NavGroup({
  title,
  items,
  close,
}: {
  title: string;
  items: NavItem[];
  close: () => void;
}) {
  const pathname = usePathname();
  if (!items.length) return null;
  return (
    <div className="qa-nav-group">
      <p>{title}</p>
      <ul>
        {items.map(({ href, label, icon: Icon, active, activate }) => (
          <li key={href}>
            <Link
              className="qa-nav-link"
              href={href}
              current={active ?? href === pathname}
              onClick={(event) => {
                close();
                if (activate) {
                  event.preventDefault();
                  activate();
                }
              }}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </Link>
            <span className="qa-nav-tooltip" aria-hidden="true">
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Disclosure({
  label,
  icon,
  children,
  onOpen,
  className,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
  onOpen?: () => void;
  className?: string;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const menu = details.current;
      if (
        menu?.open &&
        event.target instanceof Node &&
        !menu.contains(event.target)
      )
        menu.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  return (
    <details
      ref={details}
      className={['qa-disclosure', className].filter(Boolean).join(' ')}
      onToggle={(event) => {
        if (event.currentTarget.open) onOpen?.();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false;
          summary.current?.focus();
        }
      }}
    >
      <summary ref={summary} aria-label={label}>
        {icon}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div className="qa-disclosure-panel">{children}</div>
    </details>
  );
}

type ProjectOption = { id: string; name: string; code: string };

function ProjectPicker({ project }: { project?: ShellProject }) {
  const [result, setResult] = useState<Page<ProjectOption>>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  function load(cursor?: string) {
    setLoading(true);
    setError(false);
    const query = new URLSearchParams({ state: 'ACTIVE', limit: '25' });
    if (cursor) query.set('cursor', cursor);
    void get<Page<ProjectOption>>('/projects?' + query)
      .then(
        (data) => setResult(data),
        () => setError(true),
      )
      .finally(() => setLoading(false));
  }

  return (
    <Disclosure
      label={
        project ? project.name + ' — Selecionar projeto' : 'Selecionar projeto'
      }
      icon={
        <>
          <Folders size={17} aria-hidden="true" />
          <span>{project?.name ?? 'Selecionar projeto'}</span>
        </>
      }
      className="qa-project-picker"
      onOpen={() => load()}
    >
      <strong>Projetos ativos</strong>
      {loading ? (
        <p role="status">Carregando projetos…</p>
      ) : error ? (
        <>
          <p>Falha ao carregar os projetos.</p>
          <Button variant="secondary" onClick={() => load()}>
            Tentar novamente
          </Button>
        </>
      ) : result?.items.length ? (
        <ul>
          {result.items.map((item) => (
            <li key={item.id}>
              <Link
                href={'/projetos/' + item.id}
                current={project?.id === item.id}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Nenhum projeto ativo disponível.</p>
      )}
      {result?.nextCursor && !loading && !error && (
        <Button
          variant="secondary"
          onClick={() => load(result.nextCursor ?? undefined)}
        >
          Mais projetos
        </Button>
      )}
      <Link href="/projetos">Ver todos os projetos</Link>
    </Disclosure>
  );
}

export function AppShellNavigation({
  title,
  identity,
  project,
  projectContext,
  busy,
  onLogout,
  children,
}: {
  title: string;
  identity: Identity;
  project?: ShellProject;
  projectContext: 'header' | 'page';
  busy: boolean;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (mobileOpen)
      sidebar.current
        ?.querySelector<HTMLButtonElement>('.qa-mobile-close')
        ?.focus();
  }, [mobileOpen]);
  const base = project ? '/projetos/' + project.id : '';
  const suffix = project?.back
    ? '?voltar=' + encodeURIComponent(project.back)
    : '';
  const section =
    base && pathname.startsWith(base)
      ? pathname.slice(base.length).split('/')[1]
      : '';
  const projectItems = projectSections.filter(({ capability }) =>
    project?.capabilities.includes(capability),
  );
  const accessPath = project?.capabilities.includes('prj.members.manage')
    ? 'membros'
    : project?.capabilities.includes('prj.teams.manage')
      ? 'equipes'
      : undefined;
  const settings = projectSettingsPermissions.some((code) =>
    project?.capabilities.includes(code),
  );
  const isAccess = section === 'membros' || section === 'equipes';
  const projectLink = (segment: string) =>
    base + (segment ? '/' + segment : '') + suffix;

  const inTestCenter = pathname.startsWith('/central-testes');
  const group = inTestCenter
    ? 'Central de Testes'
    : pathname.startsWith('/administracao')
      ? 'Administração'
      : pathname.startsWith('/conta')
        ? 'Preferências'
        : 'Projetos';
  const crumbs = [{ id: 'group', label: group }];
  if (!project && title !== group) crumbs.push({ id: 'page', label: title });
  const close = () => setMobileOpen(false);
  const avatar = identity.displayName
    .trim()
    .slice(0, 1)
    .toLocaleUpperCase('pt-BR');

  return (
    <div
      className="qa-app-shell"
      data-collapsed={collapsed}
      data-mobile-open={mobileOpen}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && mobileOpen && !event.defaultPrevented) {
          close();
          mobileTrigger.current?.focus();
        }
        if (event.key === 'Tab' && mobileOpen) {
          const links = Array.from(
            sidebar.current?.querySelectorAll<HTMLElement>('a[href], button') ??
              [],
          ).filter((item) => item.getClientRects().length);
          const start = links.at(0);
          const end = links.at(-1);
          if (event.shiftKey && document.activeElement === start && end) {
            event.preventDefault();
            end.focus();
          } else if (
            !event.shiftKey &&
            document.activeElement === end &&
            start
          ) {
            event.preventDefault();
            start.focus();
          }
        }
      }}
    >
      <aside
        ref={sidebar}
        id="qa-sidebar"
        className="qa-sidebar"
        aria-label="Barra lateral"
      >
        <div className="qa-sidebar-brand">
          <Link href="/projetos" className="qa-brand">
            <span className="qa-brand-mark">
              <ClipboardCheck size={18} aria-hidden="true" />
            </span>
            <strong>Plataforma QA</strong>
          </Link>
          <button
            className="qa-icon-button qa-desktop-toggle"
            type="button"
            aria-controls="qa-sidebar-links"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir navegação' : 'Recolher navegação'}
            onClick={() => saveCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
          <button
            className="qa-icon-button qa-mobile-close"
            type="button"
            aria-label="Fechar navegação"
            onClick={() => {
              close();
              mobileTrigger.current?.focus();
            }}
          >
            <X size={18} />
          </button>
        </div>
        <nav
          id="qa-sidebar-links"
          className="qa-sidebar-nav"
          aria-label="Navegação principal"
        >
          <NavGroup
            title="Visão geral"
            close={close}
            items={[
              {
                href: '/projetos' + (project?.back ? '?' + project.back : ''),
                label: 'Projetos',
                icon: Folders,
                active: !project && pathname.startsWith('/projetos'),
              },
              {
                href:
                  '/central-testes' + (project ? '?projeto=' + project.id : ''),
                label: 'Central de Testes',
                icon: ListChecks,
                active: inTestCenter,
              },
            ]}
          />
          <NavGroup
            title="Administração"
            close={close}
            items={administration.filter((item) =>
              item.access.some((permission) =>
                identity.capabilities.includes(permission),
              ),
            )}
          />
          <NavGroup
            title="Preferências"
            close={close}
            items={[
              ...preferences,
              {
                href: '#qa-shell-theme',
                label: 'Tema',
                icon: Palette,
                activate: () =>
                  requestAnimationFrame(() =>
                    document.getElementById('qa-shell-theme')?.focus(),
                  ),
              },
            ]}
          />
        </nav>
      </aside>
      {mobileOpen && (
        <button
          className="qa-sidebar-backdrop"
          aria-label="Fechar menu lateral"
          tabIndex={-1}
          onClick={() => {
            close();
            mobileTrigger.current?.focus();
          }}
        />
      )}
      <div className="qa-workspace">
        <Header
          navigation={
            <>
              <button
                ref={mobileTrigger}
                className="qa-icon-button qa-mobile-toggle"
                type="button"
                aria-controls="qa-sidebar"
                aria-expanded={mobileOpen}
                aria-label="Abrir navegação"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={20} />
              </button>
              {project && (
                <Link
                  className="qa-project-return"
                  href={'/projetos' + (project.back ? '?' + project.back : '')}
                >
                  Voltar a projetos
                </Link>
              )}
              {projectContext === 'header' && (
                <ProjectPicker project={project} />
              )}
            </>
          }
          breadcrumb={project ? null : <Breadcrumb items={crumbs} />}
          actions={
            <div className="qa-header-actions">
              {identity.role === 'QA' && <ActiveExecutionClock />}
              <ThemeSelector id="qa-shell-theme" />
              <Disclosure
                label="Menu do usuário"
                icon={
                  <span className="qa-avatar" aria-hidden="true">
                    {avatar}
                  </span>
                }
              >
                <strong>{identity.displayName}</strong>
                <Link href="/conta/senha">Alterar senha</Link>
                <Link href="/conta/sessoes">Minhas sessões</Link>
                <Button variant="secondary" busy={busy} onClick={onLogout}>
                  <LogOut size={16} aria-hidden="true" /> Sair
                </Button>
              </Disclosure>
            </div>
          }
        />
        {project && (
          <nav aria-label="Navegação do projeto" className="qa-project-nav">
            <div className="qa-project-tabs">
              {projectItems.map(({ segment, label }) => (
                <Link
                  key={segment}
                  href={projectLink(segment)}
                  current={(section ?? '') === segment}
                >
                  {label}
                </Link>
              ))}
            </div>
            {(accessPath || settings) && (
              <Disclosure
                key={pathname}
                label="Mais opções do projeto"
                icon={<span>Mais</span>}
                className="qa-project-more"
              >
                {accessPath && (
                  <Link href={projectLink(accessPath)} current={isAccess}>
                    Acesso ao projeto
                  </Link>
                )}
                {settings && (
                  <Link
                    href={projectLink('configuracoes')}
                    current={section === 'configuracoes'}
                  >
                    Configurações
                  </Link>
                )}
              </Disclosure>
            )}
          </nav>
        )}
        {children}
      </div>
    </div>
  );
}
