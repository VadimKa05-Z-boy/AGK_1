import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Chip, FormControl, InputLabel, MenuItem, Paper, Select, Typography } from '@mui/material';
import { useFleet } from '../store';
import { fmtDateTime } from '../domain';
import { EmptyState, PageHeader, StatusChip } from '../components/ui';
export default function History() {
  const { db } = useFleet();
  const nav = useNavigate();
  const [action, setAction] = useState('all');
  const audit = useMemo(() => db.audit.filter((a) => action === 'all' || a.action === action), [db.audit, action]);
  const actions = useMemo(() => [...new Set(db.audit.map((a) => a.action))], [db.audit]);
  return (
    <Box>
      <PageHeader title="История изменений" subtitle="Аудит действий и переходы статусов (FSM)" />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 3, alignItems: 'start' }}>
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}><Typography variant="h6">Журнал аудита</Typography>
            <FormControl size="small" sx={{ minWidth: 160 }}><InputLabel>Действие</InputLabel><Select value={action} label="Действие" onChange={(e) => setAction(String(e.target.value))}><MenuItem value="all">Все</MenuItem>{actions.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}</Select></FormControl></Box>
          <Box sx={{ display: 'grid', gap: 1.2, maxHeight: 560, overflow: 'auto' }}>
            {audit.length === 0 && <EmptyState title="Записей нет" />}
            {audit.map((a) => <Box key={a.id} sx={{ p: 1.5, borderRadius: 2, border: '1px solid rgba(20,26,34,0.1)' }}><Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 0.5 }}><Chip size="small" label={a.action} color={a.action === 'DELETE' ? 'error' : a.action === 'CREATE' ? 'success' : 'default'} /><Typography variant="caption" className="fh-mono">{fmtDateTime(a.at)}</Typography></Box><Typography variant="body2">{a.summary}</Typography></Box>)}
          </Box>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Переходы статусов</Typography>
          <Box sx={{ display: 'grid', gap: 1.4, maxHeight: 560, overflow: 'auto' }}>
            {db.statusHistory.length === 0 && <EmptyState title="Переходов нет" />}
            {db.statusHistory.map((h) => { const v = db.vehicles.find((x) => x.id === h.vehicleId); const emp = db.employees.find((e) => e.id === h.userId); return (
              <Box key={h.id} onClick={() => v && nav(`/vehicles/${v.id}`)} sx={{ p: 1.5, borderRadius: 2, border: '1px solid rgba(20,26,34,0.1)', cursor: v ? 'pointer' : 'default', '&:hover': { borderColor: '#FFB020' } }}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 0.6 }}>{h.from && <StatusChip status={h.from} />} → <StatusChip status={h.to} /><Typography variant="caption" className="fh-mono">{fmtDateTime(h.at)}</Typography></Box>
                <Typography variant="body2" fontWeight={700}>{v?.licensePlate ?? 'Удалённый автомобиль'}</Typography>
                <Typography variant="caption" color="text.secondary">{h.reason} · {emp?.fullName ?? 'Система'}</Typography>
              </Box> ); })}
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
