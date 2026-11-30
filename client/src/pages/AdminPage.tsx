import { useEffect, useMemo, useState } from 'react';
import {
  Box, Paper, Typography, TextField, MenuItem, Select, FormControl, InputLabel,
  InputAdornment, Chip, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Avatar, IconButton, Tooltip, Alert, Snackbar, CircularProgress,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BlockIcon from '@mui/icons-material/Block';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import KeyIcon from '@mui/icons-material/Key';
import { api } from '../api/client';
import type { UserDto } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const SM: Record<string, { label: string; color: string; bg: string }> = {
  ACTIVE: { label: 'Активен', color: '#1FA971', bg: 'rgba(31,169,113,0.15)' },
  PENDING: { label: 'Ожидает', color: '#F5A623', bg: 'rgba(245,166,35,0.15)' },
  BLOCKED: { label: 'Заблокирован', color: '#FF5C5C', bg: 'rgba(255,92,92,0.15)' },
};
const lbl = { color: 'var(--text-2)' };

export default function AdminPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [roleF, setRoleF] = useState('all');
  const [statusF, setStatusF] = useState('all');
  const [sort, setSort] = useState('new');
  const [snack, setSnack] = useState<{ msg: string; undo?: () => void } | null>(null);

  const load = async () => {
    setLoading(true);
    try { setUsers(await api.users()); setErr(null); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    const t = window.setInterval(load, 20000);
    return () => window.clearInterval(t);
  }, []);

  const filtered = useMemo(() => {
    let l = users.filter(u =>
      (!q || u.name.toLowerCase().includes(q.toLowerCase()))
      && (roleF === 'all' || u.role === roleF)
      && (statusF === 'all' || u.status === statusF));
    if (sort === 'new') l = [...l].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    if (sort === 'online') l = [...l].sort((a, b) => Number(b.online) - Number(a.online));
    return l;
  }, [users, q, roleF, statusF, sort]);

  const patch = async (id: number, p: { role?: string; status?: string }, msg: string, undo?: () => void) => {
    try {
      const u = await api.patchUser(id, p);
      setUsers(prev => prev.map(x => (x.id === id ? u : x)));
      setSnack({ msg, undo });
    } catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
  };

  const changePassword = (u: UserDto) => {
    const pw = prompt(`Новый пароль для ${u.name} (мин. 4 символа):`);
    if (!pw) return;
    if (pw.length < 4) { setSnack({ msg: 'Пароль слишком короткий' }); return; }
    api.patchPassword(u.id, pw).then(() => {
      setSnack({ msg: `Пароль ${u.name} изменён` });
    }).catch(e => setSnack({ msg: e.message }));
  };

  const remove = async (u: UserDto) => {
    if (!confirm(`Удалить ${u.name}?`)) return;
    try {
      await api.deleteUser(u.id);
      setUsers(p => p.filter(x => x.id !== u.id));
      setSnack({ msg: `${u.name} удалён`, undo: () => load() });
    } catch (e) { setSnack({ msg: e instanceof Error ? e.message : 'Ошибка' }); }
  };

  const stats = {
    total: users.length,
    pending: users.filter(u => u.status === 'PENDING').length,
    online: users.filter(u => u.online).length,
    admins: users.filter(u => u.role === 'ADMIN').length,
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ color: 'var(--text)', fontWeight: 900 }}>Пользователи и доступ</Typography>
          <Typography sx={{ color: 'var(--text-2)', mt: 0.5 }}>Подтверждайте заявки и выдавайте роли</Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} onClick={load} variant="outlined"
          sx={{ color: 'var(--link)', borderColor: 'var(--border-2)' }}>Обновить</Button>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2,1fr)', md: 'repeat(4,1fr)' }, gap: 2, mb: 3 }}>
        {[
          { l: 'Всего', v: stats.total, c: '#2E6BFF' },
          { l: 'Ожидают', v: stats.pending, c: '#F5A623' },
          { l: 'Онлайн', v: stats.online, c: '#1FA971' },
          { l: 'Админов', v: stats.admins, c: '#7B3FF2' },
        ].map(s => (
          <Paper key={s.l} elevation={0} sx={{
            p: 2, borderRadius: 3, bgcolor: 'var(--panel)',
            border: '1px solid var(--border)', borderLeft: `4px solid ${s.c}`,
          }}>
            <Typography sx={{ color: 'var(--text-2)', fontSize: '0.8rem', fontWeight: 700 }}>{s.l}</Typography>
            <Typography sx={{ color: 'var(--text)', fontSize: '1.8rem', fontWeight: 900 }}>{s.v}</Typography>
          </Paper>
        ))}
      </Box>

      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}

      <Paper elevation={0} sx={{
        p: 2, mb: 2, borderRadius: 3, bgcolor: 'var(--panel)',
        border: '1px solid var(--border)', display: 'flex', gap: 2, flexWrap: 'wrap',
      }}>
        <TextField size="small" placeholder="Поиск по имени…" value={q} onChange={e => setQ(e.target.value)}
          sx={{ flex: 1, minWidth: 200, '& .MuiInputBase-root': { color: 'var(--text)' } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'var(--text-3)' }} fontSize="small" />
              </InputAdornment>
            ),
          }} />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel sx={lbl}>Роль</InputLabel>
          <Select value={roleF} label="Роль" onChange={e => setRoleF(e.target.value)} sx={{ color: 'var(--text)' }}>
            <MenuItem value="all">Все</MenuItem>
            <MenuItem value="ADMIN">Админ</MenuItem>
            <MenuItem value="WORKER">Работник</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel sx={lbl}>Статус</InputLabel>
          <Select value={statusF} label="Статус" onChange={e => setStatusF(e.target.value)} sx={{ color: 'var(--text)' }}>
            <MenuItem value="all">Все</MenuItem>
            <MenuItem value="ACTIVE">Активен</MenuItem>
            <MenuItem value="PENDING">Ожидает</MenuItem>
            <MenuItem value="BLOCKED">Блок</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel sx={lbl}>Сортировка</InputLabel>
          <Select value={sort} label="Сортировка" onChange={e => setSort(e.target.value)} sx={{ color: 'var(--text)' }}>
            <MenuItem value="new">Сначала новые</MenuItem>
            <MenuItem value="name">По имени</MenuItem>
            <MenuItem value="online">Сначала онлайн</MenuItem>
          </Select>
        </FormControl>
      </Paper>

      <TableContainer component={Paper} elevation={0} sx={{
        borderRadius: 3, bgcolor: 'var(--panel)', border: '1px solid var(--border)', maxHeight: 520,
      }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              {['Пользователь', 'Роль', 'Статус', 'Онлайн', 'Создан', 'Действия'].map(h => (
                <TableCell key={h} sx={{ bgcolor: 'var(--thead)', color: 'var(--text-2)', fontWeight: 800 }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6 }}><CircularProgress sx={{ color: '#2E6BFF' }} /></TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center" sx={{ color: 'var(--text-3)', py: 6 }}>Никого не найдено</TableCell></TableRow>
            ) : filtered.map(u => (
              <TableRow key={u.id} hover sx={{ '& td': { borderColor: 'var(--border)', color: 'var(--text)' } }}>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar src={u.avatar} sx={{ width: 32, height: 32, bgcolor: u.role === 'ADMIN' ? '#7B3FF2' : '#2E6BFF', fontWeight: 800 }}>
                      {u.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Typography sx={{ fontWeight: 700 }}>{u.name}{u.id === me?.id ? ' (вы)' : ''}</Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Select size="small" value={u.role}
                    onChange={e => patch(u.id, { role: e.target.value }, `Роль ${u.name}: ${e.target.value}`)}
                    sx={{ color: u.role === 'ADMIN' ? '#7B3FF2' : '#1FA971', fontWeight: 700, minWidth: 120 }}>
                    <MenuItem value="WORKER">Работник</MenuItem>
                    <MenuItem value="ADMIN">Админ</MenuItem>
                  </Select>
                </TableCell>
                <TableCell>
                  <Chip size="small" label={SM[u.status].label} sx={{ bgcolor: SM[u.status].bg, color: SM[u.status].color, fontWeight: 800 }} />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: u.online ? '#1FA971' : '#98a2b3', boxShadow: u.online ? '0 0 8px #1FA971' : 'none' }} />
                    <Typography sx={{ fontSize: '0.8rem', color: u.online ? '#1FA971' : 'var(--text-3)' }}>
                      {u.online ? 'онлайн' : 'офлайн'}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell sx={{ fontSize: '0.8rem', color: 'var(--text-2)' }}>
                  {new Date(u.createdAt).toLocaleDateString('ru-RU')}
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {u.status === 'PENDING' && (
                      <>
                        <Tooltip title="Подтвердить">
                          <IconButton size="small" sx={{ color: '#1FA971' }}
                            onClick={() => patch(u.id, { status: 'ACTIVE' }, `${u.name} активирован`)}>
                            <CheckCircleIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Отклонить">
                          <IconButton size="small" sx={{ color: '#FF5C5C' }}
                            onClick={() => patch(u.id, { status: 'BLOCKED' }, `${u.name} отклонён`,
                              () => patch(u.id, { status: 'PENDING' }, 'Отменено'))}>
                            <BlockIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                    {u.status !== 'PENDING' && (
                      <Tooltip title={u.status === 'BLOCKED' ? 'Разблокировать' : 'Заблокировать'}>
                        <IconButton size="small" sx={{ color: u.status === 'BLOCKED' ? '#1FA971' : '#F5A623' }}
                          onClick={() => patch(u.id, { status: u.status === 'BLOCKED' ? 'ACTIVE' : 'BLOCKED' }, 'Статус обновлён',
                            () => patch(u.id, { status: u.status }, 'Отменено'))}>
                          <BlockIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Сменить пароль">
                      <IconButton size="small" sx={{ color: '#F5A623' }} onClick={() => changePassword(u)}>
                        <KeyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Удалить">
                      <IconButton size="small" sx={{ color: '#FF5C5C' }} disabled={u.id === me?.id} onClick={() => remove(u)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Snackbar open={!!snack} autoHideDuration={5000} onClose={() => setSnack(null)}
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