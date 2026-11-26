import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, Typography, Tabs, Tab, Chip, Button, TextField, InputAdornment,
  MenuItem, Select, FormControl, InputLabel, Drawer, Divider, Tooltip,
  Snackbar, Alert, CircularProgress, Switch, FormControlLabel,
} from '@mui/material';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import MapIcon from '@mui/icons-material/Map';
import LocalParkingIcon from '@mui/icons-material/LocalParking';
import PlaceIcon from '@mui/icons-material/Place';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { api } from '../api/client';
import type { VehicleDto, ZoneDto } from '../api/client';
import { getStatus } from '../data/vehicles';
import { useAuth } from '../auth/AuthContext';

const lbl = { color: 'rgba(230,238,255,0.6)' };
const zoneColor = (z: ZoneDto) => (z.kind === 'parking' ? '#1FA971' : '#2E6BFF');
const spotLabel = (n: number) => 'P-' + String(n).padStart(2, '0');

export default function MapPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [zones, setZones] = useState<ZoneDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<'geo' | 'plan'>('geo');
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [showArchive, setShowArchive] = useState(false);
  const [selZone, setSelZone] = useState<string | null>(null);
  const [planZone, setPlanZone] = useState('z-kaluga');
  const [drawer, setDrawer] = useState<VehicleDto | null>(null);
  const [dZone, setDZone] = useState('');
  const [dSpot, setDSpot] = useState('');
  const [snack, setSnack] = useState<string | null>(null);
  const mapBox = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [v, z] = await Promise.all([api.vehicles(), api.zones()]);
      setVehicles(v); setZones(z); setErr(null);
      setPlanZone(prev => (z.some(x => x.id === prev && x.kind === 'parking') ? prev : (z.find(x => x.kind === 'parking')?.id ?? prev)));
    } catch (e) { setErr(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    const t = window.setInterval(load, 30000);
    return () => window.clearInterval(t);
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return vehicles.filter(v =>
      (showArchive || !v.archive)
      && (statusF === 'all' || v.status === statusF)
      && (!q || v.vin.toLowerCase().includes(q) || v.model.toLowerCase().includes(q)));
  }, [vehicles, search, statusF, showArchive]);

  const byZone = useMemo(() => {
    const m = new Map<string, VehicleDto[]>();
    for (const v of filtered) {
      if (!v.zoneId) continue;
      m.set(v.zoneId, [...(m.get(v.zoneId) ?? []), v]);
    }
    return m;
  }, [filtered]);
  const unassigned = useMemo(() => filtered.filter(v => !v.zoneId), [filtered]);
  const stats = useMemo(() => {
    let park = 0, test = 0;
    for (const z of zones) {
      const c = byZone.get(z.id)?.length ?? 0;
      if (z.kind === 'parking') park += c; else test += c;
    }
    return { park, test, un: unassigned.length };
  }, [zones, byZone, unassigned]);

  // инициализация карты один раз
  useEffect(() => {
    if (tab !== 'geo' || !mapBox.current || mapRef.current) return;
    const map = L.map(mapBox.current, { center: [54.6, 34.5], zoom: 5, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; layerRef.current = null; };
  }, [tab]);

  // маркеры зон при изменении данных/фильтров
  useEffect(() => {
    const lg = layerRef.current;
    if (!lg) return;
    lg.clearLayers();
    for (const z of zones) {
      const list = byZone.get(z.id) ?? [];
      if (list.length === 0) continue;
      const active = selZone === z.id;
      const html =
        '<div style="width:38px;height:38px;border-radius:50%;background:' + zoneColor(z) +
        ';border:3px solid ' + (active ? '#ffffff' : 'rgba(255,255,255,0.85)') +
        ';box-shadow:0 6px 16px rgba(0,0,0,0.45);display:grid;place-items:center;color:#fff;font-weight:800;font-size:14px;cursor:pointer">' +
        list.length + '</div>';
      const icon = L.divIcon({ html, className: '', iconSize: [38, 38], iconAnchor: [19, 19] });
      const mk = L.marker([z.lat, z.lon], { icon, title: z.name });
      mk.on('click', () => {
        setSelZone(z.id);
        mapRef.current?.flyTo([z.lat, z.lon], 8, { duration: 0.8 });
      });
      lg.addLayer(mk);
    }
  }, [zones, byZone, selZone]);

  const flyToZone = (id: string) => {
    const z = zones.find(x => x.id === id);
    if (z) mapRef.current?.flyTo([z.lat, z.lon], 8, { duration: 0.8 });
  };

  const openDrawer = (v: VehicleDto) => {
    setDrawer(v); setDZone(v.zoneId ?? ''); setDSpot(v.spot ?? '');
  };
  const saveDrawer = async () => {
    if (!drawer) return;
    try {
      const nv = await api.patchVehicle(drawer.id, { zoneId: dZone, spot: dSpot });
      setDrawer(nv);
      setVehicles(prev => prev.map(x => (x.id === nv.id ? nv : x)));
      setSnack('Размещение обновлено, в журнале появилась запись о перемещении');
    } catch (e) { setSnack(e instanceof Error ? e.message : 'Ошибка'); }
  };

  // план парковки: раскладка по местам
  const plan = useMemo(() => {
    const z = zones.find(x => x.id === planZone);
    const cap = z?.capacity ?? 0;
    const inZone = (byZone.get(planZone) ?? []).slice().sort((a, b) => a.vin.localeCompare(b.vin));
    const spots = new Map<number, VehicleDto>();
    const used = new Set<number>();
    for (const v of inZone) {
      const n = parseInt(String(v.spot).replace(/\D/g, ''), 10);
      if (v.spot && Number.isFinite(n) && n >= 1 && n <= cap && !used.has(n)) { spots.set(n, v); used.add(n); }
    }
    let next = 1;
    for (const v of inZone) {
      if ([...spots.values()].includes(v)) continue;
      while (next <= cap && used.has(next)) next++;
      if (next <= cap) { spots.set(next, v); used.add(next); }
    }
    return { zone: z, cap, spots };
  }, [zones, planZone, byZone]);

  const selList = selZone ? (byZone.get(selZone) ?? []) : null;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: '#fff', fontWeight: 900 }}>Карта и размещение</Typography>
          <Typography sx={{ color: 'rgba(230,238,255,0.6)', mt: 0.5 }}>
            Где находятся автомобили: парковки и испытательные площадки
          </Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} onClick={load} variant="outlined"
          sx={{ color: '#9db9ff', borderColor: 'rgba(120,150,255,0.4)' }}>Обновить</Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
        <Chip label={`Всего: ${filtered.length}`} sx={{ bgcolor: 'rgba(46,107,255,0.15)', color: '#9db9ff', fontWeight: 700 }} />
        <Chip icon={<LocalParkingIcon sx={{ color: '#7fe0b4 !important' }} />} label={`На парковке: ${stats.park}`}
          sx={{ bgcolor: 'rgba(31,169,113,0.15)', color: '#7fe0b4', fontWeight: 700 }} />
        <Chip icon={<PlaceIcon sx={{ color: '#9db9ff !important' }} />} label={`На испытаниях: ${stats.test}`}
          sx={{ bgcolor: 'rgba(46,107,255,0.15)', color: '#9db9ff', fontWeight: 700 }} />
        {stats.un > 0 && (
          <Chip label={`Не распределены: ${stats.un}`} sx={{ bgcolor: 'rgba(245,166,35,0.15)', color: '#ffd58a', fontWeight: 700 }} />
        )}
      </Box>

      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}

      <Paper elevation={0} sx={{
        p: 2, mb: 2, borderRadius: 3, bgcolor: 'rgba(17,23,40,0.85)',
        border: '1px solid rgba(120,150,255,0.2)', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center',
      }}>
        <Tabs value={tab} onChange={(_, x) => setTab(x)} sx={{ minHeight: 40, '& .MuiTab-root': { color: 'rgba(230,238,255,0.6)', fontWeight: 700, minHeight: 40 }, '& .Mui-selected': { color: '#7fb0ff' } }}>
          <Tab value="geo" icon={<MapIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Гео-карта" />
          <Tab value="plan" icon={<LocalParkingIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="План парковки" />
        </Tabs>
        <Box sx={{ flex: 1 }} />
        <TextField size="small" placeholder="Поиск VIN / модель…" value={search} onChange={e => setSearch(e.target.value)}
          sx={{ minWidth: 200, '& .MuiInputBase-root': { color: '#fff' } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'rgba(230,238,255,0.5)' }} fontSize="small" />
              </InputAdornment>
            ),
          }} />
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel sx={lbl}>Статус</InputLabel>
          <Select value={statusF} label="Статус" onChange={e => setStatusF(e.target.value)} sx={{ color: '#fff' }}>
            <MenuItem value="all">Все</MenuItem>
            <MenuItem value="НЗП">НЗП</MenuItem>
            <MenuItem value="В работе">В работе</MenuItem>
            <MenuItem value="Списан">Списан</MenuItem>
          </Select>
        </FormControl>
        <FormControlLabel sx={{ color: 'rgba(230,238,255,0.7)' }}
          control={<Switch checked={showArchive} onChange={e => setShowArchive(e.target.checked)} />}
          label="Архив" />
      </Paper>

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress sx={{ color: '#2E6BFF' }} /></Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 340px' }, gap: 2 }}>
          {/* левая часть: карта или план */}
          <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden', bgcolor: 'rgba(17,23,40,0.85)', border: '1px solid rgba(120,150,255,0.2)', p: tab === 'plan' ? 2.5 : 0 }}>
            {tab === 'geo' ? (
              <Box ref={mapBox} sx={{ height: { xs: 380, md: 560 }, width: '100%', bgcolor: '#0e1526' }} />
            ) : (
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 800 }}>
                    {plan.zone?.name ?? 'Парковка'} · занято {plan.spots.size} из {plan.cap}
                  </Typography>
                  <FormControl size="small" sx={{ minWidth: 220 }}>
                    <InputLabel sx={lbl}>Парковка</InputLabel>
                    <Select value={planZone} label="Парковка" onChange={e => setPlanZone(e.target.value)} sx={{ color: '#fff' }}>
                      {zones.filter(z => z.kind === 'parking').map(z => (
                        <MenuItem key={z.id} value={z.id}>{z.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(4,1fr)', sm: 'repeat(6,1fr)', md: 'repeat(8,1fr)' }, gap: 1 }}>
                  {Array.from({ length: plan.cap }, (_, i) => i + 1).map(n => {
                    const v = plan.spots.get(n);
                    const st = v ? getStatus(v.status) : null;
                    return v ? (
                      <Tooltip key={n} title={`${v.model} · ${v.vin.slice(-6)} · ${v.status}`}>
                        <Box onClick={() => openDrawer(v)} sx={{
                          borderRadius: 2, p: 1, cursor: 'pointer', textAlign: 'center',
                          bgcolor: st?.bg ?? 'rgba(120,150,255,0.1)',
                          border: '1px solid ' + (st?.color ?? '#2E6BFF'),
                          transition: 'transform .15s', '&:hover': { transform: 'scale(1.05)' },
                        }}>
                          <Typography sx={{ fontSize: '0.68rem', color: 'rgba(230,238,255,0.5)', fontWeight: 700 }}>{spotLabel(n)}</Typography>
                          <Typography sx={{ fontSize: '0.78rem', color: '#fff', fontWeight: 800 }} noWrap>{v.model}</Typography>
                          <Typography sx={{ fontSize: '0.66rem', color: 'rgba(230,238,255,0.6)' }}>…{v.vin.slice(-4)}</Typography>
                        </Box>
                      </Tooltip>
                    ) : (
                      <Box key={n} sx={{
                        borderRadius: 2, p: 1, textAlign: 'center',
                        border: '1px dashed rgba(120,150,255,0.3)', color: 'rgba(230,238,255,0.35)',
                      }}>
                        <Typography sx={{ fontSize: '0.68rem', fontWeight: 700 }}>{spotLabel(n)}</Typography>
                        <Typography sx={{ fontSize: '0.72rem' }}>свободно</Typography>
                      </Box>
                    );
                  })}
                </Box>
                <Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
                  {['НЗП', 'В работе', 'Списан'].map(s => {
                    const st = getStatus(s);
                    return (
                      <Box key={s} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: st.color }} />
                        <Typography sx={{ fontSize: '0.75rem', color: 'rgba(230,238,255,0.6)' }}>{s}</Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            )}
          </Paper>

          {/* правая панель */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Paper elevation={0} sx={{ borderRadius: 3, bgcolor: 'rgba(17,23,40,0.85)', border: '1px solid rgba(120,150,255,0.2)', p: 1.5 }}>
              <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '0.9rem', mb: 1, px: 0.5 }}>Зоны</Typography>
              {zones.map(z => {
                const c = byZone.get(z.id)?.length ?? 0;
                return (
                  <Box key={z.id} onClick={() => { setSelZone(z.id); if (tab === 'geo') flyToZone(z.id); }}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 2, cursor: 'pointer',
                      bgcolor: selZone === z.id ? 'rgba(46,107,255,0.18)' : 'transparent',
                      '&:hover': { bgcolor: 'rgba(46,107,255,0.12)' },
                    }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: zoneColor(z), flexShrink: 0 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ color: '#e6eeff', fontSize: '0.85rem', fontWeight: 700 }} noWrap>{z.name}</Typography>
                      <Typography sx={{ color: 'rgba(230,238,255,0.5)', fontSize: '0.72rem' }}>
                        {z.kind === 'parking' ? 'парковка' : 'испытания'} · {z.city}
                      </Typography>
                    </Box>
                    <Chip size="small" label={c} sx={{ bgcolor: 'rgba(120,150,255,0.15)', color: '#9db9ff', fontWeight: 800 }} />
                  </Box>
                );
              })}
            </Paper>

            <Paper elevation={0} sx={{ borderRadius: 3, bgcolor: 'rgba(17,23,40,0.85)', border: '1px solid rgba(120,150,255,0.2)', p: 1.5, flexGrow: 1, maxHeight: 420, overflowY: 'auto' }}>
              <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '0.9rem', mb: 1, px: 0.5 }}>
                {selList ? (zones.find(z => z.id === selZone)?.name ?? '') : 'Не распределены'}
              </Typography>
              {(selList ?? unassigned).length === 0 ? (
                <Typography sx={{ color: 'rgba(230,238,255,0.5)', fontSize: '0.85rem', px: 0.5, py: 2 }}>
                  {selList ? 'В этой зоне машин нет.' : 'Все машины привязаны к зонам.'}
                </Typography>
              ) : (
                (selList ?? unassigned).map(v => {
                  const st = getStatus(v.status);
                  return (
                    <Box key={v.id} onClick={() => openDrawer(v)} sx={{
                      display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 2, cursor: 'pointer',
                      '&:hover': { bgcolor: 'rgba(46,107,255,0.12)' },
                    }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: v.color, border: '1px solid rgba(255,255,255,0.3)', flexShrink: 0 }} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ color: '#e6eeff', fontSize: '0.85rem', fontWeight: 700 }} noWrap>{v.model}</Typography>
                        <Typography sx={{ color: 'rgba(230,238,255,0.5)', fontSize: '0.72rem' }} noWrap>
                          …{v.vin.slice(-6)} · {v.mileage.toLocaleString('ru-RU')} км{v.spot ? ' · ' + v.spot : ''}
                        </Typography>
                      </Box>
                      <Chip size="small" label={st.label} sx={{ bgcolor: st.bg, color: st.color, fontWeight: 700 }} />
                    </Box>
                  );
                })
              )}
            </Paper>
          </Box>
        </Box>
      )}

      {/* drawer машины */}
      <Drawer anchor="right" open={!!drawer} onClose={() => setDrawer(null)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 380 }, bgcolor: '#101728', borderLeft: '1px solid rgba(120,150,255,0.25)', p: 3 } }}>
        {drawer && (
          <Box>
            <Typography variant="h6" sx={{ color: '#fff', fontWeight: 900, mb: 0.5 }}>{drawer.model}</Typography>
            <Typography sx={{ color: 'rgba(230,238,255,0.6)', fontSize: '0.85rem', mb: 2 }}>VIN: {drawer.vin}</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
              <Chip label={getStatus(drawer.status).label} sx={{ bgcolor: getStatus(drawer.status).bg, color: getStatus(drawer.status).color, fontWeight: 800 }} />
              {drawer.archive && <Chip label="В архиве" sx={{ bgcolor: 'rgba(138,148,166,0.2)', color: '#aab4c8' }} />}
            </Box>
            <Divider sx={{ borderColor: 'rgba(120,150,255,0.2)', mb: 2 }} />
            <Typography sx={{ color: 'rgba(230,238,255,0.6)', fontSize: '0.85rem', mb: 0.5 }}>Текущая зона</Typography>
            <Typography sx={{ color: '#fff', fontWeight: 700, mb: 2 }}>
              {drawer.zoneId ? zones.find(z => z.id === drawer.zoneId)?.name ?? drawer.zoneId : 'не назначена'}
              {drawer.spot ? ` · место ${drawer.spot}` : ''}
            </Typography>
            {user?.role === 'ADMIN' ? (
              <>
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel sx={lbl}>Зона</InputLabel>
                  <Select value={dZone} label="Зона" onChange={e => setDZone(e.target.value)} sx={{ color: '#fff' }}>
                    <MenuItem value="">Не назначена</MenuItem>
                    {zones.map(z => <MenuItem key={z.id} value={z.id}>{z.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField fullWidth size="small" label="Место / бокс" value={dSpot}
                  onChange={e => setDSpot(e.target.value)} placeholder="P-07 или бокс 3"
                  sx={{ mb: 2, '& .MuiInputBase-root': { color: '#fff' } }} InputLabelProps={{ sx: lbl }} />
                <Button fullWidth variant="contained" onClick={saveDrawer}
                  sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', fontWeight: 700, mb: 1.5 }}>
                  Сохранить размещение
                </Button>
              </>
            ) : (
              <Typography sx={{ color: 'rgba(230,238,255,0.5)', fontSize: '0.8rem', mb: 2 }}>
                Менять зону и место может только администратор.
              </Typography>
            )}
            <Button fullWidth variant="outlined" startIcon={<OpenInNewIcon />} onClick={() => nav('/catalog/' + drawer.id)}
              sx={{ color: '#9db9ff', borderColor: 'rgba(120,150,255,0.4)' }}>
              Открыть карточку
            </Button>
          </Box>
        )}
      </Drawer>

      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setSnack(null)}>{snack}</Alert>
      </Snackbar>
    </Box>
  );
}