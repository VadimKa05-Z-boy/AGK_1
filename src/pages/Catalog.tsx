import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Button, Checkbox, Chip, Drawer, FormControl, IconButton, InputAdornment, InputLabel, MenuItem, Paper, Select, TextField, Tooltip, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import FilterListIcon from '@mui/icons-material/FilterList';
import DeleteIcon from '@mui/icons-material/Delete';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import VisibilityIcon from '@mui/icons-material/Visibility';
import * as XLSX from 'xlsx';
import type { SavedView, Vehicle, VehicleStatus } from '../types';
import { fmtKm, STATUSES, STATUS_META, uid, vehicleConfig, vehicleLabel } from '../domain';
import { useFleet } from '../store';
import { CarArt, EmptyState, PageHeader, StatusChip } from '../components/ui';
import VehicleFormDialog from '../components/VehicleFormDialog';
import StatusDialog from '../components/StatusDialog';
import ImportDialog from '../components/ImportDialog';
export default function Catalog() {
  const { db, deleteVehicles, reorder, saveView, deleteView } = useFleet();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [statuses, setStatuses] = useState<VehicleStatus[]>([]);
  const [make, setMake] = useState('all');
  const [location, setLocation] = useState('all');
  const [sort, setSort] = useState('manual');
  const [selected, setSelected] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [statusIds, setStatusIds] = useState<string[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [quick, setQuick] = useState<Vehicle | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [viewName, setViewName] = useState('');
  useEffect(() => { if (params.get('new') === '1') { setFormOpen(true); params.delete('new'); setParams(params, { replace: true }); } }, [params, setParams]);
  const makes = useMemo(() => [...new Set(db.models.map((m) => m.make))].sort(), [db.models]);
  const locations = useMemo(() => [...new Set(db.vehicles.map((v) => v.location))].sort(), [db.vehicles]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const arr = db.vehicles.filter((v) => { const label = vehicleLabel(db, v).toLowerCase(); const hit = !q || v.vin.toLowerCase().includes(q) || v.licensePlate.toLowerCase().includes(q) || label.includes(q); return hit && (statuses.length === 0 || statuses.includes(v.status)) && (make === 'all' || label.startsWith(make.toLowerCase())) && (location === 'all' || v.location === location); });
    const by: Record<string, (a: Vehicle, b: Vehicle) => number> = { manual: (a, b) => a.order - b.order, name: (a, b) => vehicleLabel(db, a).localeCompare(vehicleLabel(db, b)), year: (a, b) => b.year - a.year, mileage: (a, b) => a.currentMileageKm - b.currentMileageKm, updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt) };
    return [...arr].sort(by[sort] ?? by.manual);
  }, [db, query, statuses, make, location, sort]);
  const exportRows = (ids?: string[]) => {
    const src = ids ? list.filter((v) => ids.includes(v.id)) : list;
    const rows = src.map((v) => ({ VIN: v.vin, Госномер: v.licensePlate, Марка: vehicleLabel(db, v).split(' ')[0], Модель: vehicleLabel(db, v).split(' ').slice(1).join(' '), Статус: v.status, Пробег: v.currentMileageKm, Местоположение: v.location }));
    const ws = XLSX.utils.json_to_sheet(rows); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Каталог'); XLSX.writeFile(wb, 'fleethub-catalog.xlsx');
  };
  const applyView = (v: SavedView) => { setQuery(v.query); setStatuses(v.statuses); setMake(v.make); setLocation(v.location); setSort(v.sort); };
  const filters = (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box><Typography variant="subtitle2" sx={{ mb: 1 }}>Статус</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>{STATUSES.map((s) => <Chip key={s} label={STATUS_META[s].label} onClick={() => setStatuses((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s])} sx={{ bgcolor: statuses.includes(s) ? STATUS_META[s].color : STATUS_META[s].soft, color: statuses.includes(s) ? '#fff' : STATUS_META[s].color, border: `1px solid ${STATUS_META[s].color}55` }} />)}</Box>
      </Box>
      <FormControl size="small"><InputLabel>Марка</InputLabel><Select value={make} label="Марка" onChange={(e) => setMake(String(e.target.value))}><MenuItem value="all">Все марки</MenuItem>{makes.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}</Select></FormControl>
      <FormControl size="small"><InputLabel>Местоположение</InputLabel><Select value={location} label="Местоположение" onChange={(e) => setLocation(String(e.target.value))}><MenuItem value="all">Все локации</MenuItem>{locations.map((l) => <MenuItem key={l} value={l}>{l}</MenuItem>)}</Select></FormControl>
      <FormControl size="small"><InputLabel>Сортировка</InputLabel><Select value={sort} label="Сортировка" onChange={(e) => setSort(String(e.target.value))}><MenuItem value="manual">Ручной порядок (drag)</MenuItem><MenuItem value="name">По названию</MenuItem><MenuItem value="year">По году (новые)</MenuItem><MenuItem value="mileage">По пробегу</MenuItem><MenuItem value="updated">По обновлению</MenuItem></Select></FormControl>
      <Box><Typography variant="subtitle2" sx={{ mb: 1 }}>Сохранённые виды</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>{db.savedViews.map((v) => <Chip key={v.id} label={v.name} onClick={() => applyView(v)} onDelete={() => deleteView(v.id)} size="small" />)}</Box>
        <Box sx={{ display: 'flex', gap: 1, mt: 1.2 }}><TextField size="small" placeholder="Название вида" value={viewName} onChange={(e) => setViewName(e.target.value)} /><Button size="small" variant="outlined" startIcon={<BookmarkIcon />} disabled={!viewName.trim()} onClick={() => { saveView({ id: uid(), name: viewName.trim(), query, statuses, make, location, sort }); setViewName(''); }}>Сохранить</Button></Box>
      </Box>
    </Box>
  );
  return (
    <Box>
      <PageHeader title="Каталог автомобилей" subtitle={`Найдено: ${list.length} из ${db.vehicles.length}`} actions={<><Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>Импорт</Button><Button variant="outlined" startIcon={<DownloadIcon />} onClick={() => exportRows()}>Экспорт</Button><Button variant="contained" color="secondary" startIcon={<AddIcon />} onClick={() => { setEditing(null); setFormOpen(true); }}>Автомобиль</Button></>} />
      <Paper variant="outlined" sx={{ p: 1.5, mb: 2.5, display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Поиск: VIN, госномер, модель…" value={query} onChange={(e) => setQuery(e.target.value)} sx={{ flex: 1, minWidth: 220 }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} />
        <Button sx={{ display: { md: 'none' } }} startIcon={<FilterListIcon />} onClick={() => setFiltersOpen(true)}>Фильтры</Button>
        {selected.length > 0 && <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><Chip color="secondary" label={`Выбрано: ${selected.length}`} /><Button size="small" startIcon={<SwapVertIcon />} onClick={() => setStatusIds(selected)}>Статус</Button><Button size="small" startIcon={<DownloadIcon />} onClick={() => exportRows(selected)}>Excel</Button><Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => { deleteVehicles(selected); setSelected([]); }}>Удалить</Button></Box>}
      </Paper>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '280px 1fr' }, gap: 3, alignItems: 'start' }}>
        <Paper variant="outlined" sx={{ p: 2.2, display: { xs: 'none', md: 'block' }, position: 'sticky', top: 84 }}>{filters}</Paper>
        <Box>
          {list.length === 0 ? <EmptyState title="Ничего не найдено" hint="Измените запрос или сбросьте фильтры." /> : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: '1fr 1fr 1fr' }, gap: 2.2 }}>
              {list.map((v, i) => { const cfg = vehicleConfig(db, v); const isSel = selected.includes(v.id); return (
                <Paper key={v.id} variant="outlined" className="fh-card fh-rise" draggable={sort === 'manual'} onDragStart={() => setDragId(v.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragId && dragId !== v.id) reorder(dragId, v.id); setDragId(null); }} sx={{ overflow: 'hidden', animationDelay: `${Math.min(i, 8) * 50}ms`, borderColor: isSel ? '#FFB020' : undefined, borderWidth: isSel ? 2 : 1, cursor: sort === 'manual' ? 'grab' : 'default' }}>
                  <Box sx={{ position: 'relative' }}>
                    <CarArt color={cfg?.color ?? '#8A94A6'} plate={v.licensePlate} />
                    <Checkbox checked={isSel} onChange={() => setSelected((p) => isSel ? p.filter((x) => x !== v.id) : [...p, v.id])} sx={{ position: 'absolute', top: 6, left: 6, bgcolor: 'rgba(255,255,255,0.85)', borderRadius: 1.5 }} />
                    <Box sx={{ position: 'absolute', top: 10, right: 10 }}><StatusChip status={v.status} /></Box>
                  </Box>
                  <Box sx={{ p: 2 }}>
                    <Typography fontWeight={800} noWrap>{vehicleLabel(db, v)}</Typography>
                    <Typography variant="caption" className="fh-mono" sx={{ display: 'block', mb: 1 }}>{v.vin}</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}><Typography variant="body2" color="text.secondary">{v.year} · {fmtKm(v.currentMileageKm)}</Typography><Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: '45%' }}>{v.location}</Typography></Box>
                    <Box sx={{ display: 'flex', gap: 1 }}><Button fullWidth size="small" variant="contained" onClick={() => nav(`/vehicles/${v.id}`)}>Подробнее</Button><Tooltip title="Быстрый просмотр"><IconButton onClick={() => setQuick(v)}><VisibilityIcon /></IconButton></Tooltip></Box>
                  </Box>
                </Paper> ); })}
            </Box>
          )}
        </Box>
      </Box>
      <Drawer anchor="left" open={filtersOpen} onClose={() => setFiltersOpen(false)} sx={{ '& .MuiDrawer-paper': { width: 320, p: 2.5 } }}><Typography variant="h6" sx={{ mb: 2 }}>Фильтры</Typography>{filters}</Drawer>
      <Drawer anchor="right" open={!!quick} onClose={() => setQuick(null)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 440 } } }}>
        {quick && <Box><CarArt color={vehicleConfig(db, quick)?.color ?? '#8A94A6'} plate={quick.licensePlate} height={190} />
          <Box sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}><Typography variant="h6">{vehicleLabel(db, quick)}</Typography><StatusChip status={quick.status} /></Box>
            <Typography variant="caption" className="fh-mono" sx={{ display: 'block', mb: 2 }}>{quick.vin}</Typography>
            {[['Госномер', quick.licensePlate], ['Год', String(quick.year)], ['Пробег', fmtKm(quick.currentMileageKm)], ['Местоположение', quick.location], ['Статус SAP', quick.statusSap]].map(([k, val]) => <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.8, borderBottom: '1px dashed rgba(20,26,34,0.12)' }}><Typography variant="body2" color="text.secondary">{k}</Typography><Typography variant="body2" fontWeight={700}>{val}</Typography></Box>)}
            <Box sx={{ display: 'flex', gap: 1, mt: 2.5 }}><Button fullWidth variant="contained" color="secondary" onClick={() => nav(`/vehicles/${quick.id}`)}>Открыть карточку</Button><Button variant="outlined" onClick={() => { setEditing(quick); setFormOpen(true); setQuick(null); }}>Изменить</Button></Box>
          </Box></Box>}
      </Drawer>
      <VehicleFormDialog open={formOpen} onClose={() => setFormOpen(false)} vehicle={editing} />
      <StatusDialog open={statusIds.length > 0} onClose={() => { setStatusIds([]); setSelected([]); }} ids={statusIds} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </Box>
  );
}
