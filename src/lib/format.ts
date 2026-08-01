export function formatCurrency(value: number): string {
  if (isNaN(value)) return '0,00 €';
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(value)
    .replace('EUR', '€')
    .trim();
}

export function formatDate(dateString: string | Date | undefined): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatTime(dateString: string | Date | undefined): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatDateTime(dateString: string | Date | undefined): string {
  if (!dateString) return '-';
  return `${formatDate(dateString)} ${formatTime(dateString)}`;
}

export function formatOrderNumber(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

export function getElapsedTimeMinutes(createdAt: string): number {
  const created = new Date(createdAt).getTime();
  const now = new Date().getTime();
  const diffMs = now - created;
  return Math.max(0, Math.floor(diffMs / 60000));
}

export function getElapsedTimeFormatted(createdAt: string): string {
  const created = new Date(createdAt).getTime();
  const now = new Date().getTime();
  const diffSec = Math.max(0, Math.floor((now - created) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
