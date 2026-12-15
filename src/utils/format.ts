/** Format a Date as YYYY-MM-DD (UTC). */
export const formatDate = (date: Date): string =>
  date.toISOString().slice(0, 10);
