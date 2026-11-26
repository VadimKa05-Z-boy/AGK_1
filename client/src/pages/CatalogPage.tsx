import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, MenuItem, Select, FormControl, InputLabel, InputAdornment,
  Chip, Button, Grid, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Alert, Snackbar, IconButton, Tooltip, Skeleton,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import ImageIcon from '@mui/icons-material/Image';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { api } from '../api/client';
import type { VehicleDto } from '../api/client';
import { STATUS_CONFIG, getStatus, getCarIconColor } from '../data/vehicles';
import { parseVehicleFile, exportVehicles } from '../utils/vehicleExcel';
import type { ParseResult } from '../utils/vehicleExcel';
import { useAuth } from '../auth/AuthContext';

const sel = { color: 'var(--text)' };
const lbl = { color: 'var(--text-2)' };

export default function CatalogPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [sort, setSort] = useState('default');
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const [preview, setPreview] = useState<ParseResult | null>(null);
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [snack, setSnack] = useState<{ msg: string; undo?: () => void } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    try { setVehicles(await api.vehicles()); setErr(null); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const list = vehicles.filter(v =>
      (!q || v.vin.toLowerCase().includes(q) || v.model.toLowerCase().includes(q)
        || v.option.toLowerCase().includes(q) || v.location.toLowerCase().includes(q))
      && (statusF === 'all' || v.status === statusF));
    const s = [...list];
    if (sort === 'model') s.sort((a, b) => a.model.localeCompare(b.model, 'ru'));
    if (sort === 'vin') s.sort((a, b) => a.vin.localeCompare(b.vin));
    if (sort === 'mileage-asc') s.sort((a, b) => a.mileage - b.mileage);
    if (sort === 'mileage-desc') s.sort((a, b) => b.mileage - a.mileage);
    return s;
  }, [vehicles, search, statusF, sort]);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setReading(true); setErr(null);
    try { setPreview(await parseVehicleFile(f, vehicles)); }
    catch (ex) { setErr(ex instanceof Error ? ex.message : 'Не удалось прочитать файл.'); }
    finally { setReading(false); }
  };

  const confirmImport = async () => {
    if (!preview) return;
    setImporting(true);
    try {
      const r = await api.import(preview.rows);
      const skipped = preview.skipped;
      setPreview(null);
      await load();
      setSnack({ msg: `Импорт: добавлено ${r.created}, обновлено ${r.updated}, пропущено ${skipped}` });
    } catch (e) { setErr(e instanceof Error ? e.message : 'Ошибка импорта'); }
    finally { setImporting(false); }
  };

  const remove = async (v: VehicleDto) => {
    try {
      await api.deleteVehicle(v.id);
      setVehicles(p => p.filter(x => x.id !== v.id));
      setSnack({ msg: `${v.model} удалён`, undo: () => load() });
    } catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
  };

  const nc = preview?.rows.filter(r => r.action === 'create').length ?? 0;
  const uc = preview?.rows.filter(r => r.action === 'update').length ?? 0;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: 'var(--text)', fontWeight: 900 }}>Каталог автомобилей</Typography>
          <Typography sx={{ color: 'var(--text-2)', mt: 0.5 }}>
            Всего: {vehicles.length} · Показано: {filtered.length}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden onChange={onFile} />
          <Button variant="outlined" startIcon={<UploadFileIcon />} disabled={reading}
            onClick={() => fileRef.current?.click()} sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>
            {reading ? 'Чтение…' : 'Импорт Excel'}
          </Button>
          <Button variant="outlined" startIcon={<DownloadIcon />} disabled={!vehicles.length}
            onClick={() => exportVehicles(vehicles)} sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>
            Экспорт Excel
          </Button>
        </Box>
      </Box>

      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}

      <Paper elevation={0} sx={{
        p: 2, mb: 3, borderRadius: 3, bgcolor: 'var(--panel)',
        border: '1px solid var(--border)', display: 'flex', gap: 2, flexWrap: 'wrap',
      }}>
        <TextField size="small" placeholder="Поиск по VIN, модели, опции, местонахождению…"
          value={search} onChange={e => setSearch(e.target.value)}
          sx={{ flex: 1, minWidth: 240, '& .MuiInputBase-root': { color: 'var(--text)' } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'var(--text-3)' }} fontSize="small" />
              </InputAdornment>
            ),
          }} />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel sx={lbl}>Статус</InputLabel>
          <Select value={statusF} label="Статус" onChange={e => setStatusF(e.target.value)} sx={sel}>
            <MenuItem value="all">Все статусы</MenuItem>
            {Object.keys(STATUS_CONFIG).map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel sx={lbl}>Сортировка</InputLabel>
          <Select value={sort} label="Сортировка" onChange={e => setSort(e.target.value)} sx={sel}>
            <MenuItem value="default">Как в базе</MenuItem>
            <MenuItem value="model">По модели</MenuItem>
            <MenuItem value="vin">По VIN</MenuItem>
            <MenuItem value="mileage-asc">Пробег ↑</MenuItem>
            <MenuItem value="mileage-desc">Пробег ↓</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      {loading ? (
        <Grid container spacing={3}>
          {[0, 1, 2, 3].map(i => (
            <Grid item xs={12} sm={6} md={4} xl={3} key={i}>
              <Skeleton variant="rounded" height={320} sx={{ bgcolor: 'var(--accent-soft)' }} />
            </Grid>
          ))}
        </Grid>
      ) : filtered.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, color: 'var(--text-3)' }}>
          <DirectionsCarIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
          <Typography variant="h6" sx={{ color: 'var(--text)' }}>Ничего не найдено</Typography>
          <Typography variant="body2">
            {vehicles.length === 0 ? 'Импортируйте Excel-файл, чтобы наполнить каталог.' : 'Измените параметры поиска.'}
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {filtered.map(v => {
            const st = getStatus(v.status);
            const photo = v.photos.length > 0 && !broken[v.id];
            return (
              <Grid item xs={12} sm={6} md={4} xl={3} key={v.id}>
                <Paper elevation={0} role="button" tabIndex={0}
                  onClick={() => nav('/catalog/' + v.id)}
                  onKeyDown={e => { if (e.key === 'Enter') nav('/catalog/' + v.id); }}
                  sx={{
                    borderRadius: 3, overflow: 'hidden', cursor: 'pointer',
                    bgcolor: 'var(--panel)', border: '1px solid var(--border)',
                    transition: 'transform .2s, border-color .2s, box-shadow .2s',
                    '&:hover': { transform: 'translateY(-4px)', borderColor: '#2E6BFF', boxShadow: '0 16px 40px rgba(0,0,0,0.25)' },
                    '&:hover .cp': { transform: 'scale(1.06)' },
                  }}>
                  <Box sx={{
                    height: 140, bgcolor: v.color, position: 'relative', overflow: 'hidden',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {photo ? (
                      <Box className="cp" component="img" src={v.photos[0]} alt={v.model}
                        onError={() => setBroken(b => ({ ...b, [v.id]: true }))}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform .4s' }} />
                    ) : (
                      <DirectionsCarIcon sx={{ fontSize: 64, color: getCarIconColor(v.color) }} />
                    )}
                    <Chip label={st.label} size="small"
                      sx={{ position: 'absolute', top: 12, right: 12, bgcolor: st.bg, color: st.color, fontWeight: 700, backdropFilter: 'blur(4px)' }} />
                    {v.archive && (
                      <Chip label="Архив" size="small"
                        sx={{ position: 'absolute', top: 12, left: 12, bgcolor: 'rgba(138,148,166,0.85)', color: '#fff', fontWeight: 700 }} />
                    )}
                    {v.photos.length > 1 && (
                      <Chip icon={<ImageIcon sx={{ fontSize: 14, color: '#fff !important' }} />}
                        label={v.photos.length} size="small"
                        sx={{ position: 'absolute', bottom: 12, left: 12, bgcolor: 'var(--scrim)', color: '#fff', fontWeight: 700 }} />
                    )}
                    {user?.role === 'ADMIN' && (
                      <Tooltip title="Удалить">
                        <IconButton size="small"
                          onClick={e => { e.stopPropagation(); remove(v); }}
                          sx={{
                            position: 'absolute', bottom: 8, right: 8, bgcolor: 'var(--scrim)',
                            color: '#ff8a8a', '&:hover': { bgcolor: '#FF5C5C', color: '#fff' },
                          }}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                  <Box sx={{ p: 2.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: v.color, border: '1px solid var(--border-2)', flexShrink: 0 }} />
                      <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--text)' }} noWrap>{v.model}</Typography>
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1, fontSize: '0.85rem', color: 'var(--text-2)' }} noWrap>
                      {v.option}
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'block', mb: 2, p: 0.5, bgcolor: 'var(--accent-soft)', borderRadius: 1, color: 'var(--link)' }}>
                      VIN: {v.vin}
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'var(--text-2)' }}>
                        <LocationOnIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2" noWrap>{v.location || '—'}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'var(--text-2)' }}>
                        <SpeedIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2">{v.mileage.toLocaleString('ru-RU')} км</Typography>
                      </Box>
                    </Box>
                    <Button variant="outlined" fullWidth onClick={() => nav('/catalog/' + v.id)}
                      sx={{ borderRadius: 2, fontWeight: 600, color: 'var(--link)', borderColor: 'var(--border-2)' }}>
                      Подробнее
                    </Button>
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      )}

      <Dialog open={!!preview} onClose={() => setPreview(null)} maxWidth="md" fullWidth
        PaperProps={{ sx: { bgcolor: 'var(--panel-solid)', border: '1px solid var(--border-2)' } }}>
        <DialogTitle sx={{ fontWeight: 800, color: 'var(--text)' }}>Предпросмотр импорта</DialogTitle>
        <DialogContent>
          {preview && (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                Лист «{preview.sheetName}»: новых — {nc}, обновлений — {uc}
                {preview.skipped ? `, пропущено ${preview.skipped}` : ''}.
                Повторный импорт обновляет по VIN и не дублирует комментарии.
              </Alert>
              <TableContainer sx={{ maxHeight: 360, border: '1px solid var(--border)', borderRadius: 2 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      {['VIN', 'Модель', 'Пробег', 'Местонахождение', 'Цвет', 'Действие'].map(h => (
                        <TableCell key={h} sx={{ bgcolor: 'var(--thead)', color: 'var(--text-2)', fontWeight: 800 }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {preview.rows.map(r => (
                      <TableRow key={r.vin} hover sx={{ '& td': { color: 'var(--text)', borderColor: 'var(--border)' } }}>
                        <TableCell sx={{ fontSize: '0.78rem' }}>{r.vin}</TableCell>
                        <TableCell>{r.model}</TableCell>
                        <TableCell>{r.mileage.toLocaleString('ru-RU')} км</TableCell>
                        <TableCell>{r.location || '—'}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: r.color, border: '1px solid var(--border-2)' }} />
                            {r.colorName || '—'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={r.action === 'create' ? 'Новая' : 'Обновление'}
                            sx={{
                              fontWeight: 700,
                              bgcolor: r.action === 'create' ? 'rgba(31,169,113,0.15)' : 'rgba(46,107,255,0.15)',
                              color: r.action === 'create' ? '#1FA971' : '#2E6BFF',
                            }} />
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
          <Button onClick={() => setPreview(null)} sx={{ color: 'var(--text-2)' }}>Отмена</Button>
          <Button variant="contained" disabled={importing || !preview?.rows.length} onClick={confirmImport}
            sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', fontWeight: 700 }}>
            Импортировать ({preview?.rows.length ?? 0})
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={6000} onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setSnack(null)}
          action={snack?.undo ? (
            <Button color="inherit" size="small" onClick={() => { snack.undo?.(); setSnack(null); }}>Отменить</Button>
          ) : undefined}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}