import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

export default function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, py: 1.2, borderBottom: '1px dashed var(--border)', '&:last-child': { borderBottom: 'none' } }}>
      <Box sx={{ color: 'var(--text-3)', mt: 0.2 }}>{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-3)', fontWeight: 700, textTransform: 'uppercase' }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--text)', wordBreak: 'break-word' }}>
          {value || '—'}
        </Typography>
      </Box>
    </Box>
  );
}