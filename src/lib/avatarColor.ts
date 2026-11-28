const PALETTE = [
  '#EF233C',
  '#DC2626',
  '#E11D48',
  '#EA580C',
  '#0F766E',
  '#2563EB',
  '#7C3AED',
  '#059669',
];

export function getInitials(name: string): string {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function resolveColor(seed: string, explicit?: string): string {
  if (explicit && /^#[0-9a-fA-F]{3,8}$/.test(explicit)) return explicit;
  let hash = 0;
  const s = seed || 'foundary';
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function timeAgo(iso?: string | null): string {
  if (!iso) return 'Never';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  const m = Math.floor(diff / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
