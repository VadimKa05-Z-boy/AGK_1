import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Chip, Divider, Paper, Tab, Tabs, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import DeleteIcon from '@mui/icons-material/Delete';
import { useFleet } from '../store';
import { fmtDate, fmtDateTime, fmtKm, fmtMoney, vehicleConfig, vehicleLabel } from '../domain';
import { CarArt, EmptyState, StatusChip } from '../components/ui';
import VehicleFormDialog from '../components/VehicleFormDialog';
import StatusDialog from '../components/StatusDialog';
export default function VehicleDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { db, deleteVehicles } = useFleet();
  const [tab, setTab] = useState(0);
  const [edit, setEdit] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const v = db.vehicles.find((x) => x.id === id);
  const cfg = v ? vehicleConfig(db, v) : undefined;
  const model = cfg ? db.models.find((m) => m.id === cfg.modelId) : undefined;
  const assignments = useMemo(() => db.assignments.filter((a) => a.vehicleId === id), [db.assignments, id]);
  const events = useMemo(() => db.events.filter((e) => e.vehicleId === id).sort((a, b) => b.eventDate.localeCompare(a.eventDate)), [db.events, id]);
  const docs = useMemo(() => db.documents.filter((d) => d.vehicleId === id), [db.documents, id]);
  const history = useMemo(() => db.statusHistory.filter((h) => h.vehicleId === id), [db.statusHistory, id]);
  const audit = useMemo(() => db.audit.filter((a) => a.entityId === id), [db.audit, id]);
  if (!v) return <EmptyState title="Автомобиль не найден" hint="Возможно, он был удалён." />;
  const Row = ({ k, val }: { k: string; val: string }) => <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: '1px dashed rgba(20,26,34,0.12)' }}><Typography variant="body2" color="text.secondary">{k}</Typography><Typography variant="body2" fontWeight={700} textAlign="right">{val}</Typography></Box>;
  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => nav('/catalog')} sx={{ mb: 2 }}>К каталогу</Button>
      <Paper variant="outlined" className="fh-rise" sx={{ overflow: 'hidden', mb: 3 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '380px 1fr' } }}>
          <CarArt color={cfg?.color ?? '#8A94A6'} plate={v.licensePlate} height={240} />
          <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
              <Box><Typography variant="h4">{vehicleLabel(db, v)}</Typography><Typography className="fh-mono" color="text.secondary">{v.vin} · {v.licensePlate}</Typography></Box>
              <StatusChip status={v.status} size="medium" />
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
              <Button variant="contained" color="secondary" startIcon={<SwapVertIcon />} onClick={() => setStatusOpen(true)}>Сменить статус</Button>
              <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEdit(true)}>Редактировать</Button>
              <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => { deleteVehicles([v.id]); nav('/catalog'); }}>Удалить</Button>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mt: 2.5 }}>
              <Box><Row k="Год выпуска" val={String(v.year)} /><Row k="Пробег" val={fmtKm(v.currentMileageKm)} /><Row k="Последнее использование" val={fmtDate(v.lastUsedAt)} /></Box>
              <Box><Row k="Местоположение" val={v.location} /><Row k="Статус SAP" val={v.statusSap} /><Row k="Обновлено" val={fmtDateTime(v.updatedAt)} /></Box>
            </Box>
          </Box>
        </Box>
      </Paper>
      <Paper variant="outlined">
        <Tabs value={tab} onChange={(_, x) => setTab(x)} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: '1px solid rgba(20,26,34,0.1)', px: 1 }}>
          {['Комплектация', 'Назначения', 'Документы', 'История ТО', 'Журнал изменений'].map((t) => <Tab key={t} label={t} />)}
        </Tabs>
        <Box sx={{ p: 3 }}>
          {tab === 0 && cfg && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}><Box><Row k="Двигатель" val={cfg.engine} /><Row k="Объём" val={`${cfg.engineVolumeCc} см³`} /><Row k="Мощность" val={`${cfg.enginePowerKw} кВт`} /></Box><Box><Row k="Комплектация" val={cfg.trim || '—'} /><Row k="Цвет" val={cfg.color} /><Row k="Модель" val={model?.model ?? '—'} /></Box></Box>}
          {tab === 1 && <Box sx={{ display: 'grid', gap: 1.5 }}>{assignments.length === 0 && <EmptyState title="Назначений нет" />}{assignments.map((a) => { const emp = db.employees.find((e) => e.id === a.employeeId); return <Paper key={a.id} variant="outlined" sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography fontWeight={800}>{emp?.fullName}</Typography><Typography variant="caption">{emp?.position} · {emp?.department}</Typography></Box><Box sx={{ textAlign: 'right' }}><Chip size="small" label={a.role === 'DRIVER' ? 'Водитель' : a.role === 'ENGINEER' ? 'Инженер' : 'Ответственный'} sx={{ mr: 1 }} /><Chip size="small" color={a.endDate ? 'default' : 'success'} label={a.endDate ? 'Завершено' : 'Активно'} /><Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>Приказ №{a.orderNumber} от {fmtDate(a.orderDate)}</Typography></Box></Paper>; })}</Box>}
          {tab === 2 && <Box sx={{ display: 'grid', gap: 1.5 }}>{docs.length === 0 && <EmptyState title="Документов нет" />}{docs.map((d) => <Paper key={d.id} variant="outlined" sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'space-between' }}><Box><Typography fontWeight={800}>{d.docType} №{d.docNumber}</Typography><Typography variant="caption" className="fh-mono">{d.fileKey}</Typography></Box><Typography variant="body2">Выдан: {fmtDate(d.issueDate)} · Действует до: {d.expiryDate ? fmtDate(d.expiryDate) : 'бессрочно'}</Typography></Paper>)}</Box>}
          {tab === 3 && <Box sx={{ display: 'grid', gap: 1.5 }}>{events.length === 0 && <EmptyState title="Событий ТО нет" />}{events.map((e) => <Paper key={e.id} variant="outlined" sx={{ p: 2 }}><Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between' }}><Typography fontWeight={800}>{e.title}</Typography><Chip size="small" label={e.eventType.replaceAll('_', ' ')} /></Box><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{e.comment}</Typography><Divider sx={{ my: 1 }} /><Typography variant="caption">{fmtDate(e.eventDate)} · {fmtKm(e.mileageKm)} · {fmtMoney(e.cost)} · {e.contractor}</Typography></Paper>)}</Box>}
          {tab === 4 && <Box sx={{ display: 'grid', gap: 1.2 }}>{history.map((h) => <Box key={h.id} sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}><Typography variant="caption" className="fh-mono" sx={{ width: 130 }}>{fmtDateTime(h.at)}</Typography>{h.from && <StatusChip status={h.from} />} → <StatusChip status={h.to} /><Typography variant="body2" color="text.secondary">{h.reason}</Typography></Box>)}{audit.map((a) => <Box key={a.id} sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}><Typography variant="caption" className="fh-mono" sx={{ width: 130 }}>{fmtDateTime(a.at)}</Typography><Chip size="small" label={a.action} /><Typography variant="body2">{a.summary}</Typography></Box>)}{history.length + audit.length === 0 && <EmptyState title="Журнал пуст" />}</Box>}
        </Box>
      </Paper>
      <VehicleFormDialog open={edit} onClose={() => setEdit(false)} vehicle={v} />
      <StatusDialog open={statusOpen} onClose={() => setStatusOpen(false)} ids={[v.id]} />
    </Box>
  );
}
