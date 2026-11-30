import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, Typography, TextField, MenuItem, Select, FormControl, InputLabel,
  InputAdornment, Chip, Avatar, Button, CircularProgress, Alert, Snackbar,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { api } from '../api/client';
import type { AuditEvent, UserDto, VehicleDto } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const AM: Record<string, { label: string; color: string }> = {
  REGISTER: { label: 'Регистрация', color: '#F5A623' },
  LOGIN: { label: 'Вход', color: '#1FA971' },
  LOGOUT: { label: 'Выход', color: '#8A94A6' },
  ROLE_CHANGE: { label: 'Смена роли', color: '#7B3FF2' },
  STATUS_CHANGE: { label: 'Смена статуса', color: '#2E6BFF' },
  USER_DELETE: { label: 'Удаление польз.', color: '#FF5C5C' },
  IMPORT: { label: 'Импорт Excel', color: '#2E6BFF' },
  VEHICLE_EDIT: { label: 'Правка авто', color: '#F5A623' },
  VEHICLE_DELETE: { label: 'Удаление авто', color: '#FF5C5C' },
  ENTRY_ADD: { label: 'Запись', color: '#1FA971' },
  ENTRY_DELETE: { label: 'Удаление записи', color: '#FF5C5C' },
  MOVE: { label: 'Перемещение', color: '#7B3FF2' },
  PROFILE: { label: 'Профиль', color: '#8A94A6' },
  SEED: { label: 'Инициализация', color: '#8A94A6' },
  PASSWORD_CHANGE: { label: 'Смена пароля', color: '#F5A623' },
  NAME_CHANGE: { label: 'Смена имени', color: '#8A94A6' },
};
const VEHICLE_ACTIONS = ['VEHICLE_EDIT', 'VEHICLE_DELETE', 'ENTRY_ADD', 'ENTRY_DELETE', 'MOVE', 'IMPORT'];
const USER_ACTIONS = ['REGISTER', 'ROLE_CHANGE', 'STATUS_CHANGE', 'USER_DELETE', 'PROFILE', 'PASSWORD_CHANGE', 'NAME_CHANGE'];

export default function AuditPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [online, setOnline] = useState<UserDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [af, setAf] = useState('all');
  const [sort, setSort] = useState('new');

  const load = async () => {
    try {
      const [e, o, v] = await Promise.all([api.audit(), api.online(), api.vehicles()]);
      setEvents(e); setOnline(o); setVehicles(v); setErr(null);
    } catch (ex) { setErr(ex instanceof Error ? ex.message : 'Ошибка'); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    const t = window.setInterval(load, 15000);
    return () => window.clearInterval(t);
  }, []);

  const filtered = useMemo(() => {
    let l = events.filter(e =>
      (!q || (e.actor + ' ' + (e.target ?? '') + ' ' + (e.details ?? '')).toLowerCase().includes(q.toLowerCase()))
      && (af === 'all' || e.action === af));
    if (sort === 'old') l = [...l].reverse();
    return l;
  }, [events, q, af, sort]);

  const groups = useMemo(() => {
    const m = new Map<string, AuditEvent[]>();
    for (const e of filtered) {
      const d = new Date(e.ts).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
      m.set(d, [...(m.get(d) ?? []), e]);
    }
    return [...m.entries()];
  }, [filtered]);

  const canOpen = (e: AuditEvent) =>
    VEHICLE_ACTIONS.includes(e.action) || (USER_ACTIONS.includes(e.action) && user?.role === 'ADMIN');

  const openEvent = (e: AuditEvent) => {
    if (VEHICLE_ACTIONS.includes(e.action)) {
      if (e.target && e.target !== 'catalog') {
        const v = vehicles.find(x => x.vin === e.target || x.id === e.target);
        if (v) { nav('/catalog/' + v.id); return; }
        setInfo('Автомобиль ' + e.target + ' уже удалён из каталога');
      }
      nav('/catalog'); return;
    }
    if (USER_ACTIONS.includes(e.action)) {
      if (user?.role === 'ADMIN') { nav('/admin'); return; }
      setInfo('Управление пользователями доступно только администратору');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: 'var(--text)', fontWeight: 900 }}>История и активность</Typography>
          <Typography sx={{ color: 'var(--text-2)', mt: 0.5 }}>Все действия пользователей и состояние команды</Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} onClick={load} variant="outlined"
          sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>Обновить</Button>
      </Box>

      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 3, bgcolor: 'var(--panel)', border: '1px solid rgba(31,169,113,0.35)' }}>
        <Typography sx={{ color: '#1FA971', fontWeight: 800, fontSize: '0.85rem', mb: 1.5 }}>
          СЕЙЧАС ОНЛАЙН · {online.length}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          {online.length === 0 ? (
            <Typography sx={{ color: 'var(--text-3)', fontSize: '0.85rem' }}>Никого нет в сети</Typography>
          ) : online.map(u => (
            <Chip key={u.id}
              avatar={<Avatar src={u.avatar} sx={{ bgcolor: u.role === 'ADMIN' ? '#7B3FF2' : '#2E6BFF' }}>{u.name.charAt(0).toUpperCase()}</Avatar>}
              label={`${u.name} · ${u.role === 'ADMIN' ? 'админ' : 'работник'}`}
              sx={{ bgcolor: 'rgba(31,169,113,0.12)', color: 'var(--text)', fontWeight: 700, border: '1px solid rgba(31,169,113,0.35)' }} />
          ))}
        </Box>
      </Paper>

      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}

      <Paper elevation={0} sx={{
        p: 2, mb: 2, borderRadius: 3, bgcolor: 'var(--panel)',
        border: '1px solid var(--border)', display: 'flex', gap: 2, flexWrap: 'wrap',
      }}>
        <TextField size="small" placeholder="Поиск по пользователю, объекту, деталям…" value={q} onChange={e => setQ(e.target.value)}
          sx={{ flex: 1, minWidth: 220, '& .MuiInputBase-root': { color: 'var(--text)' } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start"><SearchIcon sx={{ color: 'var(--text-3)' }} fontSize="small" /></InputAdornment>
            ),
          }} />
        <FormControl size="small" sx={{ minWidth: 190 }}>
          <InputLabel sx={{ color: 'var(--text-2)' }}>Действие</InputLabel>
          <Select value={af} label="Действие" onChange={e => setAf(e.target.value)} sx={{ color: 'var(--text)' }}>
            <MenuItem value="all">Все действия</MenuItem>
            {Object.entries(AM).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel sx={{ color: 'var(--text-2)' }}>Порядок</InputLabel>
          <Select value={sort} label="Порядок" onChange={e => setSort(e.target.value)} sx={{ color: 'var(--text)' }}>
            <MenuItem value="new">Сначала новые</MenuItem>
            <MenuItem value="old">Сначала старые</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}><CircularProgress sx={{ color: '#2E6BFF' }} /></Box>
      ) : groups.length === 0 ? (
        <Paper elevation={0} sx={{ p: 6, textAlign: 'center', borderRadius: 3, bgcolor: 'var(--panel)', border: '1px solid var(--border)' }}>
          <Typography sx={{ color: 'var(--text-3)' }}>Событий не найдено</Typography>
        </Paper>
      ) : groups.map(([day, evs]) => (
        <Box key={day} sx={{ mb: 3 }}>
          <Typography sx={{ color: 'var(--text-3)', fontWeight: 800, fontSize: '0.8rem', letterSpacing: '0.06em', mb: 1.5, textTransform: 'uppercase' }}>
            {day}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {evs.map(e => {
              const m = AM[e.action] ?? { label: e.action, color: '#8A94A6' };
              const open = canOpen(e);
              return (
                <Paper key={e.id} elevation={0} onClick={() => open && openEvent(e)} sx={{
                  p: 1.5, borderRadius: 2, bgcolor: 'var(--panel)',
                  border: '1px solid var(--border)', borderLeft: `4px solid ${m.color}`,
                  display: 'flex', gap: 1.5, alignItems: 'flex-start',
                  cursor: open ? 'pointer' : 'default',
                  transition: 'transform .15s, box-shadow .15s',
                  '&:hover': open ? { transform: 'translateX(4px)', boxShadow: '0 4px 16px rgba(46,107,255,0.15)' } : {},
                }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography sx={{ color: 'var(--text)', fontWeight: 800, fontSize: '0.9rem' }}>{e.actor}</Typography>
                      <Chip size="small" label={e.actorRole === 'ADMIN' ? 'админ' : 'работник'}
                        sx={{ height: 18, fontSize: '0.65rem', bgcolor: 'rgba(123,63,242,0.2)', color: '#7B3FF2' }} />
                      <Chip size="small" label={m.label}
                        sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700, bgcolor: m.color + '22', color: m.color }} />
                      {e.target && <Typography sx={{ color: 'var(--text-3)', fontSize: '0.78rem' }}>→ {e.target}</Typography>}
                      {open && <Chip size="small" icon={<OpenInNewIcon sx={{ fontSize: 12, color: 'var(--link) !important' }} />} label="открыть"
                        sx={{ height: 20, fontSize: '0.68rem', bgcolor: 'var(--accent-soft)', color: 'var(--link)' }} />}
                    </Box>
                    {e.details && <Typography sx={{ color: 'var(--text-2)', fontSize: '0.83rem', mt: 0.5 }}>{e.details}</Typography>}
                  </Box>
                  <Typography sx={{ color: 'var(--text-3)', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                    {new Date(e.ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                  </Typography>
                </Paper>
              );
            })}
          </Box>
        </Box>
      ))}

      <Snackbar open={!!info} autoHideDuration={3000} onClose={() => setInfo(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" variant="filled" onClose={() => setInfo(null)}>{info}</Alert>
      </Snackbar>
    </Box>
  );
}