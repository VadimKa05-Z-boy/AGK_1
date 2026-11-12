import { useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, TextField, Typography } from '@mui/material';
import type { VehicleStatus } from '../types';
import { allowedTransitions } from '../domain';
import { useFleet } from '../store';
import { StatusChip } from './ui';
interface Props { open: boolean; onClose: () => void; ids: string[]; }
export default function StatusDialog({ open, onClose, ids }: Props) {
  const { db, changeStatus } = useFleet();
  const vehicles = db.vehicles.filter((v) => ids.includes(v.id));
  const single = vehicles.length === 1 ? vehicles[0] : null;
  const options = single ? allowedTransitions(single.status) : (['AVAILABLE', 'ASSIGNED', 'UNDER_TEST', 'IN_SERVICE', 'WRITTEN_OFF'] as VehicleStatus[]);
  const [to, setTo] = useState<VehicleStatus | ''>('');
  const [reason, setReason] = useState('');
  const apply = () => { if (!to) return; changeStatus(ids, to, reason || 'Изменение через интерфейс'); setTo(''); setReason(''); onClose(); };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Смена статуса {single ? '' : `(${ids.length} авто)`}</DialogTitle>
      <DialogContent>
        {single && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}><Typography variant="body2" color="text.secondary">Текущий:</Typography><StatusChip status={single.status} /></Box>}
        {options.length === 0 ? <Alert severity="warning">Списанный автомобиль — терминальное состояние FSM. Переходы запрещены.</Alert> : (
          <RadioGroup value={to} onChange={(e) => setTo(e.target.value as VehicleStatus)}>
            {options.map((s) => <FormControlLabel key={s} value={s} control={<Radio />} label={<StatusChip status={s} />} sx={{ mb: 0.5 }} />)}
          </RadioGroup>
        )}
        <TextField fullWidth multiline minRows={2} label="Причина / основание (приказ, заявка)" value={reason} onChange={(e) => setReason(e.target.value)} sx={{ mt: 2 }} />
        {!single && <Alert severity="info" sx={{ mt: 2 }}>Недопустимые переходы будут пропущены автоматически (правила FSM).</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onClose}>Отмена</Button><Button variant="contained" color="secondary" disabled={!to || options.length === 0} onClick={apply}>Применить</Button></DialogActions>
    </Dialog>
  );
}
