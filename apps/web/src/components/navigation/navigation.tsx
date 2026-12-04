'use client';

import {
  ChevronRight,
  ClipboardCheck,
  Folders,
  Layers3,
  LayoutGrid,
} from 'lucide-react';
import { useId, type ReactNode } from 'react';

export interface NavigationItem {
  id: string;
  label: string;
}

export function Breadcrumb({ items }: { items: readonly NavigationItem[] }) {
  return (
    <nav aria-label="Localização" className="ds-crumbs">
      <ol>
        {items.map((item, index) => (
          <li
            key={item.id}
            aria-current={index === items.length - 1 ? 'page' : undefined}
          >
            {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
            <span>{item.label}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Header({
  navigation,
  breadcrumb,
  actions,
}: {
  navigation: ReactNode;
  breadcrumb: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="ds-topbar">
      <div className="ds-row">
        {navigation}
        {breadcrumb}
      </div>
      {actions}
    </header>
  );
}

export function ProjectNavigation({
  context,
  onChange,
  globalLabel,
  projectLabel,
}: {
  context: 'global' | 'project';
  onChange: (context: 'global' | 'project') => void;
  globalLabel: string;
  projectLabel: string;
}) {
  return (
    <nav className="ds-project-navigation" aria-label="Contexto do catálogo">
      <button
        type="button"
        aria-pressed={context === 'global'}
        title={globalLabel}
        onClick={() => onChange('global')}
      >
        <LayoutGrid size={17} aria-hidden="true" />
        <span>{globalLabel}</span>
      </button>
      <button
        type="button"
        aria-pressed={context === 'project'}
        title={projectLabel}
        onClick={() => onChange('project')}
      >
        <Folders size={17} aria-hidden="true" />
        <span>{projectLabel}</span>
      </button>
    </nav>
  );
}

export function Sidebar({
  id,
  children,
  onClose,
  onEscape,
  sectionLabel,
  activeLabel,
}: {
  id: string;
  children: ReactNode;
  onClose: () => void;
  onEscape: () => void;
  sectionLabel: string;
  activeLabel: string;
}) {
  return (
    <aside
      id={id}
      className="ds-sidebar"
      aria-label="Barra lateral"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onEscape();
      }}
    >
      <header className="ds-side-brand">
        <span className="ds-mark">
          <Layers3 size={19} aria-hidden="true" />
        </span>
        <span className="ds-side-copy">
          <strong>Plataforma QA</strong>
          <small>Espaço de qualidade</small>
        </span>
      </header>
      <button type="button" className="ds-mobile-close" onClick={onClose}>
        Fechar navegação
      </button>
      <div className="ds-side-caption">{sectionLabel}</div>
      {children}
      <div className="ds-side-selection">
        <ClipboardCheck size={18} aria-hidden="true" />
        <span className="ds-side-copy">{activeLabel}</span>
      </div>
    </aside>
  );
}

export function Tabs({
  items,
  value,
  onChange,
  children,
}: {
  items: readonly NavigationItem[];
  value: string;
  onChange: (id: string) => void;
  children: ReactNode;
}) {
  const prefix = useId();
  return (
    <>
      <div className="ds-tabs" role="tablist" aria-label="Demonstração">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            id={prefix + item.id}
            role="tab"
            aria-selected={item.id === value}
            aria-controls={prefix + 'panel-' + item.id}
            tabIndex={item.id === value ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => {
              const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
              const targetIndex =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? items.length - 1
                    : offset === undefined
                      ? -1
                      : (index + offset + items.length) % items.length;
              const target = items[targetIndex];
              if (target) {
                event.preventDefault();
                onChange(target.id);
                document.getElementById(prefix + target.id)?.focus();
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <section
          key={item.id}
          id={prefix + 'panel-' + item.id}
          role="tabpanel"
          aria-labelledby={prefix + item.id}
          hidden={item.id !== value}
        >
          {item.id === value ? children : null}
        </section>
      ))}
    </>
  );
}
