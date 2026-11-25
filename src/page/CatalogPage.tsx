import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Box, Typography, TextField, MenuItem, Select, FormControl, InputLabel,
  InputAdornment, Chip, Button, Grid, Paper, Dialog, DialogTitle, DialogContent,
  DialogActions, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Alert, Snackbar,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import ImageIcon from '@mui/icons-material/Image';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useNavigate } from 'react-router-dom';
import { INITIAL_VEHICLES, STATUS_CONFIG, getStatus, getCarIconColor } from '../data/vehicles';
import type { VehicleItem } from '../data/vehicles';
import { parseVehicleFile, applyImport, exportVehicles } from '../utils/vehicleExcel';
import type { ParseResult } from '../utils/vehicleExcel';

type SortBy = 'default' | 'model' | 'mileage-asc' | 'mileage-desc' | 'vin';

export default function CatalogPage() {
  const [vehicles, setVehicles] = useState<VehicleItem[]>([...INITIAL_VEHICLES]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortBy>('default');
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const [preview, setPreview] = useState<ParseResult | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snack, setSnack] = useState<{ msg: string; undo?: boolean } | null>(null);
  const trashRef = useRef<VehicleItem[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const filteredVehicles = useMemo(() => {
    const q = search.toLowerCase();
    const list = vehicles.filter((v) => {
      const matchesSearch = !q ||
        v.vin.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.option.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
    const sorted = [...list];
    if (sortBy === 'model') sorted.sort((a, b) => a.model.localeCompare(b.model, 'ru'));
    if (sortBy === 'vin') sorted.sort((a, b) => a.vin.localeCompare(b.vin));
    if (sortBy === 'mileage-asc') sorted.sort((a, b) => a.mileage - b.mileage);
    if (sortBy === 'mileage-desc') sorted.sort((a, b) => b.mileage - a.mileage);
    return sorted;
  }, [vehicles, search, statusFilter, sortBy]);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReading(true);
    setError(null);
    try {
      setPreview(await parseVehicleFile(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось прочитать файл.');
    } finally {
      setReading(false);
    }
  };

  const confirmImport = () => {
    if (!preview) return;
    const { created, updated } = applyImport(preview.rows);
    setVehicles([...INITIAL_VEHICLES]);
    setSnack({ msg: `Импорт: добавлено ${created}, обновлено ${updated}, пропущено ${preview.skipped}` });
    setPreview(null);
  };

  const clearAll = () => {
    trashRef.current = [...vehicles];
    INITIAL_VEHICLES.length = 0;
    setVehicles([]);
    setSnack({ msg: 'Каталог очищен', undo: true });
  };

  const undoClear = () => {
    if (!trashRef.current) return;
    INITIAL_VEHICLES.push(...trashRef.current);
    setVehicles([...INITIAL_VEHICLES]);
    trashRef.current = null;
    setSnack(null);
  };

  const closeSnack = () => { setSnack(null); trashRef.current = null; };

  const newCount = preview?.rows.filter((r) => r.action === 'create').length ?? 0;
  const updCount = preview?.rows.filter((r) => r.action === 'update').length ?? 0;

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', p: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>Каталог автомобилей</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Всего: {vehicles.length} · Показано: {filteredVehicles.length}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={handleFile} />
          <Button variant="outlined" startIcon={<UploadFileIcon />} disabled={reading} onClick={() => fileRef.current?.click()} sx={{ borderRadius: 2 }}>
            {reading ? 'Чтение…' : 'Импорт Excel'}
          </Button>
          <Button variant="outlined" startIcon={<DownloadIcon />} disabled={vehicles.length === 0} onClick={() => exportVehicles(vehicles)} sx={{ borderRadius: 2 }}>
            Экспорт Excel
          </Button>
          <Button variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} disabled={vehicles.length === 0} onClick={clearAll} sx={{ borderRadius: 2 }}>
            Очистить
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          size="small" placeholder="Поиск по VIN, модели, опции, местонахождению…"
          value={search} onChange={(e) => setSearch(e.target.value)}
          sx={{ flex: 1, minWidth: 240 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
        />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Статус</InputLabel>
          <Select value={statusFilter} label="Статус" onChange={(e) => setStatusFilter(e.target.value)}>
            <MenuItem value="all">Все статусы</MenuItem>
            {Object.keys(STATUS_CONFIG).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 190 }}>
          <InputLabel>Сортировка</InputLabel>
          <Select value={sortBy} label="Сортировка" onChange={(e) => setSortBy(e.target.value as SortBy)}>
            <MenuItem value="default">Как в базе</MenuItem>
            <MenuItem value="model">По модели</MenuItem>
            <MenuItem value="vin">По VIN</MenuItem>
            <MenuItem value="mileage-asc">Пробег ↑</MenuItem>
            <MenuItem value="mileage-desc">Пробег ↓</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      {filteredVehicles.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
          <DirectionsCarIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6">Ничего не найдено</Typography>
          <Typography variant="body2">
            {vehicles.length === 0 ? 'Импортируйте Excel-файл, чтобы наполнить каталог.' : 'Попробуйте изменить параметры поиска.'}
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {filteredVehicles.map((v) => {
            const status = getStatus(v.status);
            const showPhoto = v.photos.length > 0 && !broken[v.id];
            return (
              <Grid item xs={12} sm={6} md={4} xl={3} key={v.id}>
                <Paper
                  variant="outlined"
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/catalog/${v.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/catalog/${v.id}`); } }}
                  sx={{
                    borderRadius: 3, overflow: 'hidden', cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(20,26,34,0.1)', borderColor: 'secondary.main' },
                    '&:hover .card-photo': { transform: 'scale(1.06)' },
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main', outlineOffset: 2 },
                  }}
                >
                  <Box sx={{ height: 140, bgcolor: v.color, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {showPhoto ? (
                      <Box
                        className="card-photo"
                        component="img"
                        src={v.photos[0]}
                        alt={v.model}
                        onError={() => setBroken((b) => ({ ...b, [v.id]: true }))}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform .4s ease' }}
                      />
                    ) : (
                      <DirectionsCarIcon sx={{ fontSize: 64, color: getCarIconColor(v.color) }} />
                    )}
                    <Chip label={status.label} size="small"
                      sx={{ position: 'absolute', top: 12, right: 12, bgcolor: status.bg, color: status.color, fontWeight: 700, border: `1px solid ${status.color}44`, backdropFilter: 'blur(4px)' }} />
                    {v.archive && (
                      <Chip label="Архив" size="small"
                        sx={{ position: 'absolute', top: 12, left: 12, bgcolor: 'rgba(138,148,166,0.85)', color: '#fff', fontWeight: 700 }} />
                    )}
                    {v.photos.length > 1 && (
                      <Chip icon={<ImageIcon sx={{ fontSize: 14, color: '#fff !important' }} />} label={v.photos.length} size="small"
                        sx={{ position: 'absolute', bottom: 12, left: 12, bgcolor: 'rgba(10,13,16,0.6)', color: '#fff', fontWeight: 700 }} />
                    )}
                  </Box>
                  <Box sx={{ p: 2.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: v.color, border: '1px solid', borderColor: 'divider', flexShrink: 0 }} />
                      <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }} noWrap>{v.model}</Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: '0.85rem' }} noWrap>{v.option}</Typography>
                    <Typography variant="caption" className="fh-mono" sx={{ display: 'block', mb: 2, p: 0.5, bgcolor: 'action.hover', borderRadius: 1 }}>
                      VIN: {v.vin}
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                        <LocationOnIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2" noWrap>{v.location || '—'}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                        <SpeedIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2">{v.mileage.toLocaleString('ru-RU')} км</Typography>
                      </Box>
                    </Box>
                    <Button variant="outlined" fullWidth onClick={() => navigate(`/catalog/${v.id}`)} sx={{ borderRadius: 2, fontWeight: 600 }}>
                      Подробнее
                    </Button>
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Предпросмотр импорта */}
      <Dialog open={!!preview} onClose={() => setPreview(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Предпросмотр импорта</DialogTitle>
        <DialogContent>
          {preview && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                Лист «{preview.sheetName}»: новых — {newCount}, обновлений — {updCount}
                {preview.skipped > 0 ? `, пропущено пустых/неполных строк — ${preview.skipped}` : ''}.
                Повторный импорт обновляет данные по VIN и не дублирует комментарии.
              </Alert>
              <TableContainer sx={{ maxHeight: 360, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>VIN</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Модель</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Пробег</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Местонахождение</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Цвет</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Действие</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {preview.rows.map((r) => (
                      <TableRow key={r.vin} hover>
                        <TableCell className="fh-mono" sx={{ fontSize: '0.78rem' }}>{r.vin}</TableCell>
                        <TableCell>{r.model}</TableCell>
                        <TableCell>{r.mileage.toLocaleString('ru-RU')} км</TableCell>
                        <TableCell>{r.location || '—'}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: r.color, border: '1px solid', borderColor: 'divider' }} />
                            {r.colorName || '—'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={r.action === 'create' ? 'Новая' : 'Обновление'}
                            sx={{
                              fontWeight: 700,
                              bgcolor: r.action === 'create' ? 'rgba(31,169,113,0.12)' : 'rgba(46,107,255,0.12)',
                              color: r.action === 'create' ? '#1FA971' : '#2E6BFF',
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setPreview(null)}>Отмена</Button>
          <Button variant="contained" color="secondary" onClick={confirmImport} disabled={!preview || preview.rows.length === 0}>
            Импортировать ({preview?.rows.length ?? 0})
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snack} autoHideDuration={6000}
        onClose={(_, reason) => { if (reason !== 'clickaway') closeSnack(); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={closeSnack}
          action={snack?.undo ? <Button color="inherit" size="small" onClick={undoClear}>Отменить</Button> : undefined}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}