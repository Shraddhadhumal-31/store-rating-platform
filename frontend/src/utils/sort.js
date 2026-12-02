const textCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

/**
 * Sorts an array of row objects without mutating the source array.
 * Handles numbers, nulls (always pushed to the end on ascending or start consistently), and strings.
 */
export function sortRecords(records, column, direction) {
  if (!column) return records;
  const factor = direction === 'descending' ? -1 : 1;

  return [...records].sort((a, b) => {
    const valA = column.sortValue ? column.sortValue(a) : a[column.key];
    const valB = column.sortValue ? column.sortValue(b) : b[column.key];

    const emptyA = valA === null || valA === undefined || valA === '';
    const emptyB = valB === null || valB === undefined || valB === '';
    if (emptyA && emptyB) return 0;
    if (emptyA) return 1;
    if (emptyB) return -1;

    if (column.type === 'number') {
      return factor * (Number(valA) - Number(valB));
    }
    if (column.type === 'date') {
      return factor * (new Date(valA).getTime() - new Date(valB).getTime());
    }
    return factor * textCollator.compare(String(valA), String(valB));
  });
}
