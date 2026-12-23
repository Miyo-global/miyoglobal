export const PAGE_SIZE = 20;

export function paged(raw?: number) {
  const page = Math.min(100_000, Math.max(1, Math.floor(Number(raw)) || 1));
  return { page, offset: (page - 1) * PAGE_SIZE };
}
