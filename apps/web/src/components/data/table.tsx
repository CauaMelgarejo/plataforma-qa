'use client';

import { type Key, type ReactNode, useId } from 'react';
import { Button } from '../ui/primitives';

type PaginationProps = {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  label?: string;
  variant?: 'numbered' | 'simple';
};

function visiblePages(currentPage: number, total: number) {
  const pages: Array<number | 'previous-gap' | 'next-gap'> = [];
  const first = Math.max(1, Math.min(currentPage - 1, total - 2));
  const last = Math.min(total, first + 2);

  if (first > 1) pages.push(1);
  if (first > 2) pages.push('previous-gap');
  for (let page = first; page <= last; page++) pages.push(page);
  if (last < total - 1) pages.push('next-gap');
  if (last < total) pages.push(total);

  return pages;
}

export function Pagination({
  page,
  pageCount,
  onChange,
  disabled = false,
  label = 'Paginação',
  variant = 'numbered',
}: PaginationProps) {
  const total = Number.isSafeInteger(pageCount) ? Math.max(0, pageCount) : 0;
  const boundedPage = Number.isSafeInteger(page)
    ? Math.min(Math.max(1, page), total)
    : Math.min(1, total);

  function change(next: number) {
    if (!disabled && next >= 1 && next <= total && next !== boundedPage)
      onChange(next);
  }

  return (
    <nav className="ds-pagination" aria-label={label}>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || boundedPage <= 1}
        onClick={() => change(boundedPage - 1)}
      >
        Página anterior
      </Button>
      {variant === 'numbered' && total > 0 && (
        <ol className="ds-pagination-list">
          {visiblePages(boundedPage, total).map((item) =>
            typeof item === 'number' ? (
              <li key={item}>
                <Button
                  type="button"
                  size="sm"
                  variant={item === boundedPage ? 'primary' : 'ghost'}
                  aria-current={item === boundedPage ? 'page' : undefined}
                  aria-label={`Página ${item}`}
                  disabled={disabled}
                  onClick={() => change(item)}
                >
                  {item}
                </Button>
              </li>
            ) : (
              <li key={item} className="ds-pagination-gap" aria-hidden="true">
                …
              </li>
            ),
          )}
        </ol>
      )}
      <span
        className="ds-pagination-summary"
        data-numbered={variant === 'numbered' && total > 0}
        aria-live="polite"
      >
        {total > 0 ? `Página ${boundedPage} de ${total}` : 'Nenhuma página'}
      </span>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || boundedPage >= total}
        onClick={() => change(boundedPage + 1)}
      >
        Próxima página
      </Button>
    </nav>
  );
}

export type DataTableColumn<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  isRowHeader?: boolean;
};

type DataTableProps<Row> = {
  caption: string;
  className?: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => Key;
  emptyState?: ReactNode;
  loading?: boolean;
  error?: ReactNode;
};

export function DataTable<Row>({
  caption,
  className,
  columns,
  rows,
  rowKey,
  emptyState = 'Nenhum registro para exibir.',
  loading = false,
  error,
}: DataTableProps<Row>) {
  const captionId = useId();
  const hasError = error != null && error !== false;
  const status = loading ? (
    <span role="status">Carregando registros…</span>
  ) : hasError ? (
    error
  ) : (
    emptyState
  );

  return (
    <div
      className="ds-table-region"
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
    >
      <table
        className={className ? `ds-data-table ${className}` : 'ds-data-table'}
      >
        <caption id={captionId}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.id} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading || hasError || rows.length === 0 ? (
            <tr>
              <td
                className="ds-table-state"
                colSpan={Math.max(1, columns.length)}
              >
                {status}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) =>
                  column.isRowHeader ? (
                    <th key={column.id} scope="row">
                      {column.cell(row)}
                    </th>
                  ) : (
                    <td key={column.id}>{column.cell(row)}</td>
                  ),
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

type FilterPanelProps = {
  title?: string;
  children: ReactNode;
  onApply: () => void;
  onClear: () => void;
  applyLabel?: string;
  clearLabel?: string;
  busy?: boolean;
};

export function FilterPanel({
  title = 'Filtros',
  children,
  onApply,
  onClear,
  applyLabel = 'Aplicar filtros',
  clearLabel = 'Limpar filtros',
  busy = false,
}: FilterPanelProps) {
  const titleId = useId();

  return (
    <form
      className="ds-filter-panel"
      aria-labelledby={titleId}
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onApply();
      }}
    >
      <fieldset className="ds-filter-fields">
        <legend id={titleId}>{title}</legend>
        <div className="ds-filter-content">{children}</div>
      </fieldset>
      <div className="ds-filter-actions">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onClear}
          disabled={busy}
        >
          {clearLabel}
        </Button>
        <Button type="submit" size="sm" busy={busy}>
          {applyLabel}
        </Button>
      </div>
    </form>
  );
}

type MetricCardProps = {
  label: string;
  value?: string | number | null;
  unit?: string;
  fallback?: ReactNode;
  description?: ReactNode;
};

export function MetricCard({
  label,
  value,
  unit,
  fallback = 'N/D',
  description,
}: MetricCardProps) {
  const labelId = useId();
  const hasValue =
    typeof value === 'number' ? Number.isFinite(value) : Boolean(value?.trim());

  return (
    <article className="ds-metric-card" aria-labelledby={labelId}>
      <div id={labelId} className="ds-metric-label">
        {label}
      </div>
      <div className="ds-metric-value">
        {hasValue ? value : fallback}
        {hasValue && unit && <span className="ds-metric-unit">{unit}</span>}
      </div>
      {description != null && (
        <div className="ds-metric-description">{description}</div>
      )}
    </article>
  );
}
