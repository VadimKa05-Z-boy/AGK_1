import { useEffect, useState, type ChangeEvent } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField } from '@mui/material';
import type { Vehicle, VehicleStatus } from '../types';
import { STATUSES, STATUS_META, uid, vehicleConfig, vehicleLabel } from '../domain';
import { useFleet } from '../store';
interface Props { open: boolean; onClose: () => void; vehicle: Vehicle | null; }
export default function VehicleFormDialog({ open, onClose, vehicle }: Props) {
  const { db, upsertVehicle } = useFleet();
  const isNew = !vehicle;
  const cfg = vehicle ? vehicleConfig(db, vehicle) : undefined;
  const model = cfg ? db.models.find((m) => m.id === cfg.modelId) : undefined;
  const [f, setF] = useState({ vin: '', plate: '', make: '', model: '', year: 2023, mileage: 0, location: '', color: '#2E6BFF', trim: '', volume: 1600, power: 90, sap: '1000', status: 'AVAILABLE' as VehicleStatus });
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setErr(null);
    if (vehicle) setF({ vin: vehicle.vin, plate: vehicle.licensePlate, make: model?.make ?? '', model: model?.model ?? '', year: vehicle.year, mileage: vehicle.currentMileageKm, location: vehicle.location, color: cfg?.color ?? '#2E6BFF', trim: cfg?.trim ?? '', volume: cfg?.engineVolumeCc ?? 1600, power: cfg?.enginePowerKw ?? 90, sap: vehicle.statusSap, status: vehicle.status });
    else setF({ vin: '', plate: '', make: '', model: '', year: 2023, mileage: 0, location: '', color: '#2E6BFF', trim: '', volume: 1600, power: 90, sap: '1000', status: 'AVAILABLE' });
  }, [open, vehicle, model, cfg]);
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const save = () => {
    const vin = f.vin.trim().toUpperCase();
    if (vin.length !== 17) return setErr('VIN должен содержать ровно 17 символов.');
    if (db.vehicles.some((v) => v.vin === vin && v.id !== vehicle?.id)) return setErr('Автомобиль с таким VIN уже существует.');
    if (!f.plate.trim()) return setErr('Укажите госномер.');
    if (!f.make.trim() || !f.model.trim()) return setErr('Укажите марку и модель.');
    if (Number(f.mileage) < 0 || Number.isNaN(Number(f.mileage))) return setErr('Пробег не может быть отрицательным.');
    const now = new Date().toISOString();
    const existingModel = db.models.find((m) => m.make === f.make.trim() && m.model === f.model.trim());
    const nextModel = existingModel ?? { id: uid(), make: f.make.trim(), model: f.model.trim() };
    const config = { id: uid(), modelId: nextModel.id, engine: `${(Number(f.volume) / 1000).toFixed(1)}L`, engineVolumeCc: Number(f.volume), enginePowerKw: Number(f.power), trim: f.trim, color: f.color };
    const v: Vehicle = { id: vehicle?.id ?? uid(), configurationId: config.id, vin, licensePlate: f.plate.trim().toUpperCase(), year: Number(f.year), statusSap: f.sap, status: isNew ? f.status : vehicle!.status, currentParkingSpotId: vehicle?.currentParkingSpotId ?? null, location: f.location, currentMileageKm: Number(f.mileage), lastUsedAt: vehicle?.lastUsedAt ?? null, createdAt: vehicle?.createdAt ?? now, updatedAt: now, order: vehicle?.order ?? db.vehicles.length };
    upsertVehicle(v, isNew, { model: existingModel ? undefined : nextModel, config });
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isNew ? 'Новый автомобиль' : `Редактирование · ${vehicle ? vehicleLabel(db, vehicle) : ''}`}</DialogTitle>
      <DialogContent>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, pt: 1 }}>
          <TextField label="VIN (17 символов)" value={f.vin} onChange={set('vin')} inputProps={{ maxLength: 17 }} />
          <TextField label="Госномер" value={f.plate} onChange={set('plate')} />
          <TextField label="Марка" value={f.make} onChange={set('make')} />
          <TextField label="Модель" value={f.model} onChange={set('model')} />
          <TextField label="Год" type="number" value={f.year} onChange={set('year')} />
          <TextField label="Пробег, км" type="number" value={f.mileage} onChange={set('mileage')} />
          <TextField label="Объём двигателя, см³" type="number" value={f.volume} onChange={set('volume')} />
          <TextField label="Мощность, кВт" type="number" value={f.power} onChange={set('power')} />
          <TextField label="Комплектация" value={f.trim} onChange={set('trim')} />
          <TextField label="Цвет" type="color" value={f.color} onChange={set('color')} />
          <TextField label="Местоположение" value={f.location} onChange={set('location')} />
          <TextField label="Статус SAP" value={f.sap} onChange={set('sap')} />
          {isNew && <TextField select label="Начальный статус" value={f.status} onChange={set('status')} sx={{ gridColumn: { sm: '1 / -1' } }}>{STATUSES.map((s) => <MenuItem key={s} value={s}>{STATUS_META[s].label}</MenuItem>)}</TextField>}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onClose}>Отмена</Button><Button variant="contained" color="secondary" onClick={save}>{isNew ? 'Добавить' : 'Сохранить'}</Button></DialogActions>
    </Dialog>
  );
}
