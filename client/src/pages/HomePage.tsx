import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, TextField, Button, Chip, Alert, CircularProgress } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { api } from '../api/client';
import type { VehicleDto } from '../api/client';
import { COLOR_HEX } from '../data/vehicles';

const SUGGESTIONS = [
  'Сколько у нас красных машин?',
  'Что последнее обновлено у Omoda C5?',
  'Сколько машин на испытаниях?',
  'Покажи машины в Беларуси',
  'Сколько всего автомобилей?',
  'Сколько в статусе НЗП?',
];

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');

const COLOR_STEMS: Array<[string, string]> = [
  ['серебр', 'серебристый'], ['красн', 'красный'], ['син', 'синий'], ['бел', 'белый'],
  ['черн', 'чёрный'], ['зелен', 'зелёный'], ['желт', 'жёлтый'], ['голуб', 'голубой'],
  ['оранжев', 'оранжевый'], ['коричнев', 'коричневый'], ['беж', 'бежевый'],
  ['фиолет', 'фиолетовый'], ['сер', 'серый'],
];

interface Answer { text: string; to?: string; label?: string }

function findVehicle(q: string, vehicles: VehicleDto[]): VehicleDto | undefined {
  const nq = norm(q);
  const byVin = vehicles.find(v => norm(v.vin).length > 5 && nq.includes(norm(v.vin)));
  if (byVin) return byVin;
  return vehicles.find(v => {
    const nm = norm(v.model);
    return nm.length > 2 && (nq.includes(nm) || (nq.length > 3 && nm.includes(nq)));
  });
}

function processQuery(q: string, vehicles: VehicleDto[]): Answer {
  const lower = q.toLowerCase().replace(/ё/g, 'е');

  const v = findVehicle(q, vehicles);
  if (v) {
    const last = v.entries[0];
    const head = `🚗 ${v.model} · VIN ${v.vin}\nСтатус: ${v.status} · Пробег: ${v.mileage.toLocaleString('ru-RU')} км · ${v.location || 'локация не указана'}`;
    if (!last) return { text: head + '\nЗаписей пока нет.', to: '/catalog/' + v.id, label: 'Открыть карточку' };
    return {
      text: head + `\n\nПоследнее обновление (${last.kind === 'history' ? 'история' : 'комментарий'}):\n${last.text}\n— ${last.author}, ${new Date(last.createdAt).toLocaleString('ru-RU')}`,
      to: '/catalog/' + v.id, label: 'Открыть карточку',
    };
  }

  const colorHit = COLOR_STEMS.find(([st]) => lower.includes(st));
  if (colorHit && /(сколько|машин|авто|цвет)/.test(lower)) {
    const [st, canonical] = colorHit;
    const hex = (COLOR_HEX[canonical] || '').toLowerCase();
    const list = vehicles.filter(x =>
      (x.color || '').toLowerCase() === hex || norm(x.colorName || '').includes(st));
    return { text: `${canonical.charAt(0).toUpperCase() + canonical.slice(1)}их машин: ${list.length}.` + (list.length ? '\n' + list.map(x => `• ${x.model} · ${x.vin}`).join('\n') : '') };
  }

  const locs: Array<[string, string]> = [
    ['беларус', 'Беларусь'], ['белорус', 'Беларусь'], ['нами', 'НАМИ'], ['бронниц', 'Бронницы'], ['калуг', 'Калуга'],
  ];
  const locHit = locs.find(([k]) => lower.includes(k));
  if (locHit) {
    const [k, name] = locHit;
    const list = vehicles.filter(x => norm(x.location).includes(k) || (k === 'калуг' && x.zoneId === 'z-kaluga'));
    return {
      text: `В локации «${name}»: ${list.length} авто.` + (list.length ? '\n' + list.map(x => `• ${x.model} · ${x.status}`).join('\n') : ''),
      to: '/map', label: 'Открыть карту',
    };
  }

  if (lower.includes('нзп')) return { text: `В статусе НЗП: ${vehicles.filter(x => x.status === 'НЗП').length} машин.` };
  if (lower.includes('в работе')) return { text: `В работе: ${vehicles.filter(x => x.status === 'В работе').length} машин.` };
  if (lower.includes('списан')) return { text: `Списано: ${vehicles.filter(x => x.status === 'Списан').length} машин.` };

  if (lower.includes('испытани')) return { text: `На испытаниях: ${vehicles.filter(x => norm(x.location).includes('испытани')).length} авто.`, to: '/map', label: 'Открыть карту' };
  if (lower.includes('парковк')) return { text: `На парковке (Калуга): ${vehicles.filter(x => x.zoneId === 'z-kaluga').length} авто.`, to: '/map', label: 'Открыть карту' };

  if (/(сколько|всего|количеств)/.test(lower)) return { text: `Всего в каталоге: ${vehicles.length} автомобилей.`, to: '/catalog', label: 'Открыть каталог' };

  return { text: 'Не понял вопрос. Попробуй:\n• «Сколько всего машин?»\n• «Сколько красных?»\n• «Что последнее у Omoda C5?»\n• «Покажи машины в Беларуси»\n• «Сколько НЗП?»' };
}

export default function HomePage() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cache, setCache] = useState<VehicleDto[] | null>(null);

  const ask = async (query?: string) => {
    const text = (query ?? q).trim();
    if (!text) return;
    setQ(text); setLoading(true); setErr(null); setAnswer(null);
    try {
      const vehicles = cache ?? await api.vehicles();
      if (!cache) setCache(vehicles);
      setAnswer(processQuery(text, vehicles));
    } catch (e) { setErr(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setLoading(false); }
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <SmartToyIcon sx={{ fontSize: 64, color: '#2E6BFF', mb: 1 }} />
        <Typography variant="h3" sx={{ color: 'var(--text)', fontWeight: 900, mb: 1 }}>FleetOS Ассистент</Typography>
        <Typography sx={{ color: 'var(--text-2)' }}>Задай вопрос о парке автомобилей</Typography>
      </Box>

      <Paper sx={{ p: 3, bgcolor: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField fullWidth value={q} onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') ask(); }} placeholder="Напиши вопрос…"
            sx={{ '& .MuiInputBase-root': { color: 'var(--text)' } }} />
          <Button variant="contained" onClick={() => ask()} disabled={loading || !q}
            sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', minWidth: 120 }}>
            {loading ? <CircularProgress size={24} /> : <SendIcon />}
          </Button>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          {SUGGESTIONS.map(s => (
            <Chip key={s} label={s} onClick={() => ask(s)}
              sx={{ cursor: 'pointer', bgcolor: 'var(--accent-soft)', color: 'var(--link)' }} />
          ))}
        </Box>
      </Paper>

      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
      {answer && (
        <Paper sx={{ p: 3, bgcolor: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 3 }}>
          <Typography sx={{ color: 'var(--text)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{answer.text}</Typography>
          {answer.to && (
            <Button startIcon={<OpenInNewIcon />} onClick={() => nav(answer.to!)} variant="outlined"
              sx={{ mt: 2, color: 'var(--link)', borderColor: 'var(--border-2)' }}>
              {answer.label ?? 'Открыть'}
            </Button>
          )}
        </Paper>
      )}
    </Box>
  );
}