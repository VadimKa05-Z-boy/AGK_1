import { useId, type ReactNode } from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import type { VehicleStatus } from '../types';
import { STATUS_META } from '../domain';
export function StatusChip({ status, size = 'small' }: { status: VehicleStatus; size?: 'small' | 'medium' }) { const m = STATUS_META[status]; return <Chip size={size} label={m.label} sx={{ bgcolor: m.soft, color: m.color, border: `1px solid ${m.color}44`, '& .MuiChip-label': { px: 1.2 } }} />; }
export function CarArt({ color, plate, height = 150 }: { color: string; plate?: string; height?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Box sx={{ height, display: 'grid', placeItems: 'center', background: `linear-gradient(135deg, ${color}22, ${color}08 60%, rgba(21,26,33,0.05))`, borderBottom: '1px solid rgba(20,26,34,0.08)' }}>
      <svg viewBox="0 0 240 110" width="82%" height="82%" aria-hidden>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor="#151A21" /></linearGradient></defs>
        <ellipse cx="120" cy="96" rx="95" ry="8" fill="rgba(20,26,34,0.12)" />
        <path d="M28 78c2-16 10-24 26-27l18-20c6-7 14-10 24-10h44c12 0 22 4 30 12l16 17c18 3 26 12 27 28v6c0 4-3 7-7 7H35c-4 0-7-3-7-7z" fill={`url(#${id})`} />
        <path d="M78 34h40v18H64zM126 34h26c8 0 14 3 19 9l8 9h-53z" fill="rgba(242,243,239,0.85)" />
        <circle cx="70" cy="86" r="15" fill="#151A21" /><circle cx="70" cy="86" r="7" fill="#8A94A6" />
        <circle cx="176" cy="86" r="15" fill="#151A21" /><circle cx="176" cy="86" r="7" fill="#8A94A6" />
        <rect x="30" y="66" width="10" height="6" rx="2" fill="#FFB020" /><rect x="202" y="66" width="10" height="6" rx="2" fill="#E5484D" />
        {plate && <text x="120" y="72" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill="#F2F3EF">{plate}</text>}
      </svg>
    </Box>
  );
}
export function StatCard({ label, value, color, hint, delay = 0 }: { label: string; value: number | string; color: string; hint?: string; delay?: number }) {
  return (
    <Paper variant="outlined" className="fh-rise" sx={{ p: 2.2, position: 'relative', overflow: 'hidden', animationDelay: `${delay}ms` }}>
      <Box sx={{ position: 'absolute', inset: '0 auto 0 0', width: 5, bgcolor: color }} />
      <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</Typography>
      <Typography variant="h4" sx={{ mt: 0.5, color }}>{value}</Typography>
      {hint && <Typography variant="caption">{hint}</Typography>}
    </Paper>
  );
}
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <Box className="fh-rise" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-end', justifyContent: 'space-between', mb: 3 }}>
      <Box><Typography variant="h4">{title}</Typography>{subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}</Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  );
}
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderStyle: 'dashed' }}><Typography variant="h6">{title}</Typography>{hint && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{hint}</Typography>}</Paper>;
}
