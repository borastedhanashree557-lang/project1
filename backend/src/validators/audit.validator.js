import { AUDIT_CATEGORIES } from '../constants/index.js';

/**
 * Validates audit log search, category, and pagination parameters.
 */
export function validateAuditQuery(query) {
  const errors = [];
  const category = typeof query.category === 'string' ? query.category.trim() : 'All';
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const limit = query.limit === undefined ? 100 : Number(query.limit);
  const offset = query.offset === undefined ? 0 : Number(query.offset);

  if (category !== 'All' && !AUDIT_CATEGORIES.includes(category)) {
    errors.push({
      field: 'category',
      message: `category must be All or one of: ${AUDIT_CATEGORIES.join(', ')}.`,
    });
  }
  if (search.length > 100) {
    errors.push({ field: 'search', message: 'search must be at most 100 characters.' });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    errors.push({ field: 'limit', message: 'limit must be an integer between 1 and 200.' });
  }
  if (!Number.isInteger(offset) || offset < 0) {
    errors.push({ field: 'offset', message: 'offset must be a non-negative integer.' });
  }

  return { data: { category, search, limit, offset }, errors };
}
