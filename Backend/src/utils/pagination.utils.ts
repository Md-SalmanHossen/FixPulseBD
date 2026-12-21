import type { PaginationMeta } from "./sendResponse.utils.js";

export function getPagination(page: number, limit: number) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);

  return {
    skip: (safePage - 1) * safeLimit,
    take: safeLimit,
  };
}

export function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  const safeLimit = Math.max(1, limit);

  return {
    page: Math.max(1, page),
    limit: safeLimit,
    total: Math.max(0, total),
    totalPage: Math.ceil(Math.max(0, total) / safeLimit),
  };
}
