/**
 * Escapes SQL LIKE wildcards so user input is matched literally.
 */
export function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

/**
 * Resolves a safe SQL ORDER BY clause from a strict whitelist of columns.
 */
export function resolveSort(sortBy, sortOrder, columnMap, defaultKey) {
  const column = Object.prototype.hasOwnProperty.call(columnMap, sortBy)
    ? columnMap[sortBy]
    : columnMap[defaultKey];

  const direction = String(sortOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  return `${column} ${direction}`;
}
