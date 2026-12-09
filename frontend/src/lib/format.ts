export function formatPublishedDate(raw?: string | number | null): string {
  if (!raw) return '2026';
  const asNum = typeof raw === 'number' ? raw : /^\d+$/.test(String(raw).trim()) ? Number(raw) : NaN;
  const date = !Number.isNaN(asNum) ? new Date(asNum) : new Date(raw);
  if (Number.isNaN(date.getTime())) return '2026';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
