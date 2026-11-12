import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Chip, Divider, Paper, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useFleet } from '../store';
import { fmtDate, fmtKm, generateNotifications, STATUSES, STATUS_META, vehicleLabel } from '../domain';
import { CarArt, PageHeader, StatCard, StatusChip } from '../components/ui';
import VehicleFormDialog from '../components/VehicleFormDialog';
export default function Dashboard() {
  const { db, markRead } = useFleet();
  const nav = useNavigate();
  const [add, setAdd] = useState(false);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, db.vehicles.filter((v) => v.status === s).length])), [db.vehicles]);
  const recent = useMemo(() => [...db.vehicles].filter((v) => v.lastUsedAt).sort((a, b) => (b.lastUsedAt ?? '').localeCompare(a.lastUsedAt ?? '')).slice(0, 5), [db.vehicles]);
  const news = useMemo(() => generateNotifications(db), [db]);
  const total = db.vehicles.length || 1;
  return (
    <Box>
      <PageHeader title="Сводка по парку" subtitle={`Всего автомобилей: ${db.vehicles.length} · Данные обновляются локально`} actions={<Button variant="contained" color="secondary" startIcon={<AddIcon />} onClick={() => setAdd(true)}>Добавить автомобиль</Button>} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' }, gap: 2, mb: 3 }}>
        {STATUSES.map((s, i) => <StatCard key={s} label={STATUS_META[s].label} value={counts[s]} color={STATUS_META[s].color} delay={i * 70} hint={`${Math.round((counts[s] / total) * 100)}% парка`} />)}
      </Box>
      <Paper variant="outlined" className="fh-rise" sx={{ p: 2.5, mb: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Распределение по статусам</Typography>
        <Box sx={{ display: 'flex', height: 18, borderRadius: 9, overflow: 'hidden', border: '1px solid rgba(20,26,34,0.1)' }}>
          {STATUSES.map((s) => counts[s] > 0 && <Box key={s} title={`${STATUS_META[s].label}: ${counts[s]}`} sx={{ width: `${(counts[s] / total) * 100}%`, bgcolor: STATUS_META[s].color, transition: 'width .4s ease' }} />)}
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>{STATUSES.map((s) => <Chip key={s} size="small" label={`${STATUS_META[s].label} · ${counts[s]}`} sx={{ bgcolor: STATUS_META[s].soft, color: STATUS_META[s].color }} />)}</Box>
      </Paper>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.2fr 1fr' }, gap: 3 }}>
        <Paper variant="outlined" className="fh-rise" sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}><Typography variant="h6">Недавно ездили</Typography><Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => nav('/catalog')}>Каталог</Button></Box>
          <Box sx={{ display: 'grid', gap: 1.2 }}>
            {recent.map((v) => { const cfg = db.configurations.find((c) => c.id === v.configurationId); return (
              <Box key={v.id} onClick={() => nav(`/vehicles/${v.id}`)} className="fh-card" sx={{ display: 'flex', gap: 1.5, alignItems: 'center', p: 1.2, borderRadius: 2.5, border: '1px solid rgba(20,26,34,0.1)', cursor: 'pointer', bgcolor: '#fff' }}>
                <Box sx={{ width: 92, borderRadius: 2, overflow: 'hidden', flexShrink: 0 }}><CarArt color={cfg?.color ?? '#8A94A6'} height={56} /></Box>
                <Box sx={{ flex: 1, minWidth: 0 }}><Typography fontWeight={800} noWrap>{vehicleLabel(db, v)}</Typography><Typography variant="caption" className="fh-mono">{v.licensePlate} · {fmtKm(v.currentMileageKm)}</Typography></Box>
                <Box sx={{ textAlign: 'right' }}><StatusChip status={v.status} /><Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>{fmtDate(v.lastUsedAt)}</Typography></Box>
              </Box> ); })}
          </Box>
        </Paper>
        <Paper variant="outlined" className="fh-rise" sx={{ p: 2.5 }}>
          <Typography variant="h6" sx={{ mb: 1.5 }}>Лента событий</Typography>
          <Box sx={{ display: 'grid', gap: 1.2, maxHeight: 430, overflow: 'auto', pr: 0.5 }}>
            {news.map((n) => (
              <Box key={n.id} onClick={() => { markRead(n.id); nav(`/vehicles/${n.vehicleId}`); }} sx={{ p: 1.5, borderRadius: 2.5, cursor: 'pointer', border: '1px solid rgba(20,26,34,0.1)', borderLeft: `4px solid ${n.severity === 'error' ? '#E5484D' : n.severity === 'warning' ? '#FFB020' : '#2E6BFF'}`, bgcolor: db.readNotifications.includes(n.id) ? 'transparent' : 'rgba(255,176,32,0.06)', '&:hover': { borderColor: '#FFB020' } }}>
                <Typography variant="subtitle2">{n.title}</Typography><Typography variant="caption" sx={{ display: 'block', mt: 0.4 }}>{n.message}</Typography>
              </Box>
            ))}
            {news.length === 0 && <Typography variant="body2" color="text.secondary">Все системы в норме — событий по правилам нет.</Typography>}
          </Box>
          <Divider sx={{ my: 1.5 }} />
          <Typography variant="caption">Правила: ТО ≥ 13 500 км после последнего · документы ≤ 30 дней · простой в сервисе &gt; 5 дней.</Typography>
        </Paper>
      </Box>
      <VehicleFormDialog open={add} onClose={() => setAdd(false)} vehicle={null} />
    </Box>
  );
}
