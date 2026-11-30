/**
 * Date utility functions for report calculations
 */

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === dateStr;
}

export function getLocalDateString(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getDailyRange(dateStr) {
  return { start: dateStr, end: dateStr };
}

export function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  return {
    start: `${year}-${String(month).padStart(2, '0')}-01`,
    end: dateStr
  };
}

export function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const previousMonthEnd = new Date(Date.UTC(year, month - 1, 0));
  const start = `${previousMonthEnd.getUTCFullYear()}-${String(previousMonthEnd.getUTCMonth() + 1).padStart(2, '0')}-01`;
  const end = `${previousMonthEnd.getUTCFullYear()}-${String(previousMonthEnd.getUTCMonth() + 1).padStart(2, '0')}-${String(previousMonthEnd.getUTCDate()).padStart(2, '0')}`;
  return {
    start,
    end
  };
}

export function formatDateRange(start, end) {
  const formatDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  };
  return `${formatDate(start)} – ${formatDate(end)}`;
}
