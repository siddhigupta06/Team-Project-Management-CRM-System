export function getPagination(query, { defaultLimit = 10, maxLimit = 100 } = {}) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);

  if (Number.isNaN(page) || page < 1) page = 1;
  if (Number.isNaN(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;

  const skip = (page - 1) * limit;
  const sort = typeof query.sort === 'string' && query.sort.trim() ? query.sort.trim() : '-createdAt';

  return { page, limit, skip, sort };
}

export default getPagination;
