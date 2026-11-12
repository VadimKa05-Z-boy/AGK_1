import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Chip, Drawer, FormControl, InputLabel, MenuItem, Paper, Select, Typography } from '@mui/material';
import RouteIcon from '@mui/icons-material/Route';
import ClearIcon from '@mui/icons-material/Clear';
import { useFleet } from '../store';
import { fmtKm, haversineKm, STATUS_META, vehicleLabel } from '../domain';
import type { DB } from '../types';
import { CarArt, PageHeader, StatusChip } from '../components/ui';
const LOT_POS: Record<string, { x: number; y: number; w: number; h: number }> = { l1: { x: 60, y: 70, w: 300, h: 200 }, l2: { x: 620, y: 60, w: 300, h: 180 }, l3: { x: 380, y: 380, w: 320, h: 180 } };
function SchematicMap({ db, onSelect, route }: { db: DB; onSelect: (id: string) => void; route: [string, string] | null }) {
  const centers = Object.fromEntries(db.lots.map((l) => { const p = LOT_POS[l.id] ?? { x: 400, y: 300, w: 200, h: 150 }; return [l.id, { x: p.x + p.w / 2, y: p.y + p.h / 2 }]; }));
  return (
    <svg viewBox="0 0 1000 620" style={{ width: '100%', height: 'auto', display: 'block', background: 'linear-gradient(160deg,#EDEFE8,#E3E6DD)', borderRadius: 14 }}>
      <defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(20,26,34,0.06)" /></pattern></defs>
      <rect width="1000" height="620" fill="url(#grid)" />
      <path d="M0 320 C 250 300, 420 340, 640 300 S 900 260, 1000 280" stroke="#C9CDC2" strokeWidth="26" fill="none" />
      <path d="M0 320 C 250 300, 420 340, 640 300 S 900 260, 1000 280" stroke="#F2F3EF" strokeWidth="3" strokeDasharray="14 12" fill="none" />
      {route && centers[route[0]] && centers[route[1]] && <path className="fh-route" d={`M ${centers[route[0]].x} ${centers[route[0]].y} C ${(centers[route[0]].x + centers[route[1]].x) / 2} ${centers[route[0]].y - 90}, ${(centers[route[0]].x + centers[route[1]].x) / 2} ${centers[route[1]].y - 90}, ${centers[route[1]].x} ${centers[route[1]].y}`} stroke="#FFB020" strokeWidth="5" fill="none" strokeLinecap="round" />}
      {db.lots.map((lot) => { const p = LOT_POS[lot.id] ?? { x: 400, y: 300, w: 220, h: 160 }; const spots = db.spots.filter((s) => s.lotId === lot.id); return (
        <g key={lot.id}>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="16" fill="rgba(255,255,255,0.75)" stroke="rgba(20,26,34,0.18)" strokeWidth="1.5" />
          <text x={p.x + 14} y={p.y + 26} fontWeight="800" fontSize="15" fill="#141A22">{lot.name}</text>
          <text x={p.x + 14} y={p.y + 44} fontSize="10" fill="#5B6472">{lot.address}</text>
          {spots.map((s, i) => { const col = i % 2, row = Math.floor(i / 2); const sx = p.x + 24 + col * ((p.w - 60) / 2 + 12), sy = p.y + 62 + row * 62; const car = db.vehicles.find((v) => v.currentParkingSpotId === s.id); const color = car ? STATUS_META[car.status].color : '#1FA971'; return (
            <g key={s.id} style={{ cursor: car ? 'pointer' : 'default' }} onClick={() => car && onSelect(car.id)}>
              <rect x={sx} y={sy} width={(p.w - 60) / 2} height="50" rx="9" fill={car ? `${color}18` : 'rgba(31,169,113,0.08)'} stroke={color} strokeWidth="1.6" strokeDasharray={car ? '0' : '5 4'} />
              <text x={sx + 8} y={sy + 16} fontSize="9" fontWeight="700" fill="#5B6472">{s.name}</text>
              {car ? <><circle cx={sx + (p.w - 60) / 4} cy={sy + 32} r="9" fill={color} /><text x={sx + (p.w - 60) / 4 + 14} y={sy + 36} fontSize="9.5" fontWeight="800" fill="#141A22">{car.licensePlate}</text></> : <text x={sx + 8} y={sy + 36} fontSize="9.5" fontWeight="700" fill="#1FA971">Свободно</text>}
            </g> ); })}
        </g> ); })}
    </svg>
  );
}
function YandexMap({ db, onSelect, route }: { db: DB; onSelect: (id: string) => void; route: [string, string] | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const key = import.meta.env.VITE_YANDEX_MAPS_API_KEY as string | undefined;
  useEffect(() => {
    if (!key || !ref.current) return;
    let map: { destroy?: () => void; geoObjects: { add: (o: unknown) => void; removeAll: () => void } } | null = null;
    let cancelled = false;
    const w = window as unknown as { ymaps?: any };
    const init = () => {
      if (cancelled || !ref.current || !w.ymaps) return;
      map = new w.ymaps.Map(ref.current, { center: [55.7558, 37.6173], zoom: 11 }, { suppressMapOpenBlock: true });
      db.spots.forEach((s) => { const car = db.vehicles.find((v) => v.currentParkingSpotId === s.id); const label = car ? car.licensePlate : 'Свободно'; const color = car ? STATUS_META[car.status].color : '#1FA971';
        const pm = new w.ymaps.Placemark([s.lat, s.lng], { hintContent: label }, { iconLayout: 'default#imageWithContent', iconImageHref: '', iconImageSize: [1, 1], iconContentOffset: [0, 0], iconContentLayout: w.ymaps.templateLayoutFactory.createClass(`<div style="transform:translate(-50%,-50%);background:${color};color:#fff;font:700 11px Manrope;padding:4px 8px;border-radius:8px;box-shadow:0 4px 10px rgba(0,0,0,.25)">${label}</div>`) });
        pm.events.add('click', () => car && onSelect(car.id)); map!.geoObjects.add(pm); });
      if (route) { const a = db.lots.find((l) => l.id === route[0]), b = db.lots.find((l) => l.id === route[1]); if (a && b) w.ymaps.route([[a.lat, a.lng], [b.lat, b.lng]]).then((r: unknown) => { if (!cancelled && map) map.geoObjects.add(r); }).catch(() => setErr('Маршрут не построен')); }
    };
    if (w.ymaps?.ready) init();
    else { const s = document.createElement('script'); s.src = `https://api-maps.yandex.ru/2.1/?apikey=${key}&lang=ru_RU`; s.onload = () => w.ymaps?.ready(init); s.onerror = () => setErr('Не удалось загрузить Яндекс.Карты'); document.head.appendChild(s); }
    return () => { cancelled = true; map?.destroy?.(); };
  }, [key, db, onSelect, route]);
  if (err) return <Alert severity="warning">{err}</Alert>;
  return <Box ref={ref} sx={{ height: 520, borderRadius: 3.5, overflow: 'hidden' }} />;
}
export default function MapPage() {
  const { db } = useFleet();
  const nav = useNavigate();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [route, setRoute] = useState<[string, string] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const hasKey = Boolean(import.meta.env.VITE_YANDEX_MAPS_API_KEY);
  const car = db.vehicles.find((v) => v.id === selected);
  const distance = useMemo(() => { if (!route) return null; const a = db.lots.find((l) => l.id === route[0]), b = db.lots.find((l) => l.id === route[1]); return a && b ? haversineKm(a, b) : null; }, [route, db.lots]);
  const free = db.spots.filter((s) => !db.vehicles.some((v) => v.currentParkingSpotId === s.id)).length;
  return (
    <Box>
      <PageHeader title="Карта и парковки" subtitle={`${db.lots.length} площадки · ${db.spots.length} мест · свободно: ${free}`} />
      <Paper variant="outlined" sx={{ p: 2, mb: 2.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <FormControl size="small" sx={{ minWidth: 200 }}><InputLabel>Откуда</InputLabel><Select value={from} label="Откуда" onChange={(e) => setFrom(String(e.target.value))}>{db.lots.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}</Select></FormControl>
        <FormControl size="small" sx={{ minWidth: 200 }}><InputLabel>Куда</InputLabel><Select value={to} label="Куда" onChange={(e) => setTo(String(e.target.value))}>{db.lots.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}</Select></FormControl>
        <Button variant="contained" color="secondary" startIcon={<RouteIcon />} disabled={!from || !to || from === to} onClick={() => setRoute([from, to])}>Построить маршрут</Button>
        <Button startIcon={<ClearIcon />} onClick={() => { setRoute(null); setFrom(''); setTo(''); }}>Сбросить</Button>
        {distance !== null && <Chip color="secondary" label={`≈ ${distance} км по прямой`} />}
        {!hasKey && <Chip label="Демо-режим: схема парковок (Яндекс подключится при наличии ключа)" size="small" />}
      </Paper>
      <Paper variant="outlined" sx={{ p: 1.5 }}>{hasKey ? <YandexMap db={db} onSelect={setSelected} route={route} /> : <SchematicMap db={db} onSelect={setSelected} route={route} />}</Paper>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>{Object.entries(STATUS_META).map(([k, m]) => <Chip key={k} size="small" label={m.label} sx={{ bgcolor: m.soft, color: m.color }} />)}<Chip size="small" label="Свободное место" sx={{ bgcolor: 'rgba(31,169,113,0.08)', color: '#1FA971', border: '1px dashed #1FA971' }} /></Box>
      <Drawer anchor="right" open={!!car} onClose={() => setSelected(null)} sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 420 } } }}>
        {car && <Box><CarArt color={db.configurations.find((c) => c.id === car.configurationId)?.color ?? '#8A94A6'} plate={car.licensePlate} height={180} />
          <Box sx={{ p: 2.5 }}><Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}><Typography variant="h6">{vehicleLabel(db, car)}</Typography><StatusChip status={car.status} /></Box>
            <Typography variant="caption" className="fh-mono" sx={{ display: 'block', mb: 1.5 }}>{car.vin}</Typography>
            <Typography variant="body2" color="text.secondary">{car.location} · {fmtKm(car.currentMileageKm)}</Typography>
            <Button fullWidth variant="contained" color="secondary" sx={{ mt: 2 }} onClick={() => nav(`/vehicles/${car.id}`)}>Открыть карточку</Button></Box></Box>}
      </Drawer>
    </Box>
  );
}
