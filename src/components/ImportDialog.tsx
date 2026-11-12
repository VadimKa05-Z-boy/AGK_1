import { useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import * as XLSX from 'xlsx';
import type { Vehicle, VehicleStatus } from '../types';
import { STATUSES, uid } from '../domain';
import { useFleet } from '../store';
interface Row { vin: string; plate: string; make: string; model: string; status: string; mileage: number; location: string; error: string | null; }
interface Props { open: boolean; onClose: () => void; }
export default function ImportDialog({ open, onClose }: Props) {
  const { db, bulkUpsert } = useFleet();
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState('');
  const parse = async (file: File) => {
    setFileName(file.name);
    const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    const seen = new Set<string>();
    const parsed: Row[] = json.map((r) => {
      const vin = String(r['VIN'] ?? r['vin'] ?? '').trim().toUpperCase();
      const status = String(r['Статус'] ?? r['status'] ?? '').trim().toUpperCase();
      const mileage = Number(r['Пробег'] ?? r['mileage'] ?? 0);
      let error: string | null = null;
      if (vin.length !== 17) error = 'VIN ≠ 17 символов';
      else if (seen.has(vin)) error = 'Дубликат VIN в файле';
      else if (!STATUSES.includes(status as VehicleStatus)) error = `Неизвестный статус «${status}»`;
      else if (Number.isNaN(mileage) || mileage < 0) error = 'Некорректный пробег';
      seen.add(vin);
      return { vin, plate: String(r['Госномер'] ?? ''), make: String(r['Марка'] ?? ''), model: String(r['Модель'] ?? ''), status, mileage, location: String(r['Местоположение'] ?? ''), error };
    });
    setRows(parsed);
  };
  const commit = () => {
    const valid = rows.filter((r) => !r.error);
    const list = valid.map((r) => {
      const existing = db.vehicles.find((v) => v.vin === r.vin);
      const make = r.make || 'Не указано'; const modelName = r.model || 'Не указано';
      const existingModel = db.models.find((m) => m.make === make && m.model === modelName);
      const model = existingModel ?? { id: uid(), make, model: modelName };
      const config = { id: uid(), modelId: model.id, engine: '', engineVolumeCc: 1600, enginePowerKw: 90, trim: '', color: '#8A94A6' };
      const now = new Date().toISOString();
      const vehicle: Vehicle = existing
        ? { ...existing, licensePlate: r.plate || existing.licensePlate, status: r.status as VehicleStatus, currentMileageKm: r.mileage, location: r.location || existing.location, updatedAt: now }
        : { id: uid(), configurationId: config.id, vin: r.vin, licensePlate: r.plate || 'Б/Н', year: new Date().getFullYear(), statusSap: '1000', status: r.status as VehicleStatus, currentParkingSpotId: null, location: r.location, currentMileageKm: r.mileage, lastUsedAt: null, createdAt: now, updatedAt: now, order: db.vehicles.length };
      return { vehicle, isNew: !existing, model: existingModel ? undefined : model, config };
    });
    bulkUpsert(list); setRows([]); setFileName(''); onClose();
  };
  const ok = rows.filter((r) => !r.error).length; const bad = rows.length - ok;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Импорт из Excel</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Колонки файла: <b>VIN, Госномер, Марка, Модель, Статус, Пробег, Местоположение</b>. Статусы: {STATUSES.join(', ')}. Данные проверяются до записи; ошибочные строки не импортируются.</Typography>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void parse(f); }} />
        <Button variant="outlined" onClick={() => fileRef.current?.click()}>Выбрать файл…</Button>
        {fileName && <Chip label={fileName} sx={{ ml: 1 }} />}
        {rows.length > 0 && (
          <>
            <Box sx={{ display: 'flex', gap: 1, my: 2 }}><Chip color="success" label={`Готово к импорту: ${ok}`} /><Chip color={bad ? 'error' : 'default'} label={`Ошибки: ${bad}`} /></Box>
            <Box sx={{ maxHeight: 320, overflow: 'auto', border: '1px solid rgba(20,26,34,0.12)', borderRadius: 2 }}>
              <Table size="small" stickyHeader>
                <TableHead><TableRow><TableCell>VIN</TableCell><TableCell>Госномер</TableCell><TableCell>Статус</TableCell><TableCell align="right">Пробег</TableCell><TableCell>Проверка</TableCell></TableRow></TableHead>
                <TableBody>
                  {rows.map((r, i) => (
                    <TableRow key={i} sx={{ bgcolor: r.error ? 'rgba(229,72,77,0.07)' : 'rgba(31,169,113,0.06)' }}>
                      <TableCell className="fh-mono">{r.vin || '—'}</TableCell><TableCell>{r.plate || '—'}</TableCell><TableCell>{r.status}</TableCell><TableCell align="right">{r.mileage}</TableCell>
                      <TableCell>{r.error ? <Typography variant="caption" color="error">{r.error}</Typography> : <Typography variant="caption" color="success.main">OK</Typography>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </>
        )}
        {rows.length > 0 && bad > 0 && <Alert severity="warning" sx={{ mt: 2 }}>Импорт создаст/обновит только строки без ошибок ({ok}).</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onClose}>Отмена</Button><Button variant="contained" color="secondary" disabled={ok === 0} onClick={commit}>Импортировать {ok ? `(${ok})` : ''}</Button></DialogActions>
    </Dialog>
  );
}
