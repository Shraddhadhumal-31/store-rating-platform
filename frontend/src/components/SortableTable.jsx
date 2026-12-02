import { useId, useMemo, useState } from 'react';
import { sortRecords } from '../utils/sort.js';

export function SortableTable({
  title,
  caption,
  columns,
  rows,
  initialSortKey,
  initialSortDirection = 'ascending',
  emptyMessage = 'No records match your current criteria.',
  getRowKey = (row) => row.id,
  toolbarExtra = null,
}) {
  const [sortState, setSortState] = useState(() => ({
    key: initialSortKey || columns.find((c) => c.sortable)?.key || null,
    direction: initialSortDirection,
  }));
  const [statusMessage, setStatusMessage] = useState('');
  const captionId = useId();

  const activeColumn = useMemo(
    () => columns.find((c) => c.key === sortState.key) || null,
    [columns, sortState.key]
  );

  const sortedRows = useMemo(
    () => sortRecords(rows, activeColumn, sortState.direction),
    [rows, activeColumn, sortState.direction]
  );

  const handleSort = (column) => {
    const nextDirection =
      sortState.key === column.key && sortState.direction === 'ascending'
        ? 'descending'
        : 'ascending';

    setSortState({ key: column.key, direction: nextDirection });
    setStatusMessage(
      `Sorted by ${column.label}, ${nextDirection}, ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`
    );
  };

  const sortableColumns = columns.filter((c) => c.sortable);

  return (
    <section className="table-card" aria-labelledby={captionId}>
      <div className="table-toolbar">
        <div>
          <h2 id={captionId} className="table-title">
            {title}
          </h2>
          <span className="table-count">
            {sortedRows.length} {sortedRows.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        {toolbarExtra}
      </div>

      {sortableColumns.length > 0 && sortedRows.length > 0 && (
        <div className="mobile-sort-bar">
          <label htmlFor={`${captionId}-mobile-sort`} className="field-hint">
            Sort by:
          </label>
          <select
            id={`${captionId}-mobile-sort`}
            className="field-select"
            style={{ width: 'auto', minBlockSize: '38px', padding: '0.35rem 0.7rem' }}
            value={sortState.key || ''}
            onChange={(e) => {
              const col = columns.find((c) => c.key === e.target.value);
              if (col) handleSort(col);
            }}
          >
            {sortableColumns.map((col) => (
              <option key={col.key} value={col.key}>
                {col.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => activeColumn && handleSort(activeColumn)}
          >
            {sortState.direction === 'ascending' ? 'Asc ↑' : 'Desc ↓'}
          </button>
        </div>
      )}

      <div role="status" className="visually-hidden">
        {statusMessage}
      </div>

      {sortedRows.length === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-wrapper"
        >
          <table className="data-table">
            <caption className="visually-hidden">{caption || title}</caption>
            <thead>
              <tr>
                {columns.map((col) => {
                  const isSorted = sortState.key === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={isSorted ? sortState.direction : undefined}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          className="sort-btn"
                          aria-description="Sortable"
                          onClick={() => handleSort(col)}
                        >
                          <span>{col.label}</span>
                          <svg
                            className="sort-icon"
                            aria-hidden="true"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M12 5v14" />
                            <path d="m18 11-6-6-6 6" />
                          </svg>
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row) => (
                <tr key={getRowKey(row)}>
                  {columns.map((col, idx) => {
                    const content = col.render ? col.render(row) : row[col.key];
                    if (idx === 0) {
                      return (
                        <th key={col.key} scope="row" className={col.cellClassName || ''}>
                          {content}
                        </th>
                      );
                    }
                    return (
                      <td
                        key={col.key}
                        data-label={col.label}
                        className={col.cellClassName || ''}
                      >
                        {content}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
