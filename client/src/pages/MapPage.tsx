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
  const osmRef = useRef<L.TileLayer | null>(null);
  const satRef = useRef<L.TileLayer | null>(null);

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

  // инициализация карты: OSM + спутник (Esri)
  useEffect(() => {
    if (tab !== 'geo' || !mapBox.current || mapRef.current) return;
    const map = L.map(mapBox.current, { center: [54.6, 34.5], zoom: 5, zoomControl: true });
    osmRef.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap', maxZoom: 19,
    }).addTo(map);
    satRef.current = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Imagery © Esri', maxZoom: 19,
    });
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; layerRef.current = null; osmRef.current = null; satRef.current = null; };
  }, [tab]);

  // выбор зоны: парковка → спутник + места; испытания → машина в стране
  const selectZone = (id: string) => { setSelZone(id); setTab('geo'); };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const z = zones.find(x => x.id === selZone);
    if (z?.kind === 'parking') {
      satRef.current?.addTo(map); osmRef.current?.remove();
      map.flyTo([z.lat, z.lon], 18, { duration: 0.8 });
    } else {
      osmRef.current?.addTo(map); satRef.current?.remove();
      if (z) map.flyTo([z.lat, z.lon], 6, { duration: 0.8 });
    }
  }, [selZone, zones, tab]);

  // маркеры зон + сетка мест парковки
  useEffect(() => {
    const lg = layerRef.current;
    if (!lg) return;
    lg.clearLayers();
    for (const z of zones) {
      const list = byZone.get(z.id) ?? [];
      const active = selZone === z.id;
      if (z.kind === 'parking') {
        const html = '<div style="width:38px;height:38px;border-radius:50%;background:' + zoneColor(z) +
          ';border:3px solid ' + (active ? '#ffffff' : 'rgba(255,255,255,0.85)') +
          ';box-shadow:0 6px 16px rgba(0,0,0,0.45);display:grid;place-items:center;color:#fff;font-weight:800;font-size:14px;cursor:pointer">' +
          list.length + '</div>';
        const mk = L.marker([z.lat, z.lon], { icon: L.divIcon({ html, className: '', iconSize: [38, 38], iconAnchor: [19, 19] }), title: z.name });
        mk.on('click', () => selectZone(z.id));
        lg.addLayer(mk);
      } else {
        // испытательная зона: просто машина в стране
        const html = '<div style="display:flex;flex-direction:column;align-items:center;cursor:pointer">' +
          '<div style="font-size:26px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))">🚗</div>' +
          '<div style="margin-top:2px;background:' + zoneColor(z) + ';color:#fff;font:700 11px/1.4 system-ui;padding:1px 8px;border-radius:10px;border:2px solid ' + (active ? '#fff' : 'rgba(255,255,255,.7)') + '">' + list.length + '</div></div>';
        const mk = L.marker([z.lat, z.lon], { icon: L.divIcon({ html, className: '', iconSize: [40, 48], iconAnchor: [20, 24] }), title: z.name });
        mk.on('click', () => selectZone(z.id));
        lg.addLayer(mk);
      }
    }
    // сетка мест поверх спутникового фото (только для выбранной парковки)
    const sz = zones.find(x => x.id === selZone && x.kind === 'parking');
    if (sz) {
      const cap = sz.capacity || 24;
      const cols = 8;
      const dLat = 0.0000225; // ≈2.5 м
      const dLon = 0.0000386; // ≈2.5 м на широте Калуги
      const spotCars = new Map<number, VehicleDto>();
      for (const v of byZone.get(sz.id) ?? []) {
        const n = parseInt(String(v.spot).replace(/\D/g, ''), 10);
        if (Number.isFinite(n)) spotCars.set(n, v);
      }
      for (let n = 1; n <= cap; n++) {
        const row = Math.floor((n - 1) / cols);
        const col = (n - 1) % cols;
        const lat = sz.lat - row * dLat;
        const lon = sz.lon + (col - cols / 2) * dLon;
        const v = spotCars.get(n);
        const st = v ? getStatus(v.status) : null;
        const html = '<div style="width:28px;height:28px;border-radius:7px;display:grid;place-items:center;' +
          'background:' + (st ? st.color : 'rgba(255,255,255,0.9)') + ';border:2px solid #fff;' +
          'box-shadow:0 2px 8px rgba(0,0,0,.5);color:' + (st ? '#fff' : '#333') +
          ';font:700 9px/1 system-ui;cursor:pointer">' + spotLabel(n) + '</div>';
        const mk = L.marker([lat, lon], { icon: L.divIcon({ html, className: '', iconSize: [28, 28], iconAnchor: [14, 14] }) });
        mk.on('click', () => { if (v) openDrawer(v); else setSnack('Место ' + spotLabel(n) + ' свободно'); });
        lg.addLayer(mk);
      }
    }
  }, [zones, byZone, selZone, tab]);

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
      {/* …шапка страницы, чипы статистики, панель фильтров — без изменений… */}
      {/* в списке зон справа замени onClick на selectZone: */}
      {/* <Box key={z.id} onClick={() => selectZone(z.id)} …> */}
    </Box>
  );
}