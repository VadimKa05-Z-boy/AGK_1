import { useState } from 'react';
import { Box, Paper, Typography, TextField, Button, Avatar, Alert, Snackbar } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [pw, setPw] = useState('');
  const [avatar, setAvatar] = useState(user?.avatar ?? '');
  const [snack, setSnack] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setErr(null);
    try {
      const r = await api.patchProfile({
        name: name !== user?.name ? name : undefined,
        password: pw || undefined,
        avatar: avatar || undefined,
      });
      setSnack('Сохранено');
      if (r.name !== user?.name) {
        setTimeout(() => window.location.reload(), 800);
      }
    } catch (e) { setErr(e instanceof Error ? e.message : 'Ошибка'); }
  };

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4 }}>
      <Typography variant="h4" sx={{ color: 'var(--text)', fontWeight: 900, mb: 3 }}>
        Мой профиль
      </Typography>

      <Paper sx={{ p: 3, bgcolor: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <Avatar src={avatar} sx={{ width: 80, height: 80, bgcolor: '#2E6BFF', fontSize: 32 }}>
            {(name || user?.name || '?').charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography sx={{ color: 'var(--text)', fontWeight: 700, fontSize: '1.1rem' }}>{user?.name}</Typography>
            <Typography sx={{ color: 'var(--text-2)', fontSize: '0.85rem' }}>
              {user?.role === 'ADMIN' ? 'Администратор' : 'Работник'} · создан {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('ru-RU') : '—'}
            </Typography>
          </Box>
        </Box>

        <TextField fullWidth label="Имя" value={name} onChange={e => setName(e.target.value)}
          sx={{ mb: 2, '& .MuiInputBase-root': { color: 'var(--text)' } }} />

        <TextField fullWidth label="URL аватара" value={avatar}
          onChange={e => setAvatar(e.target.value)} placeholder="https://..."
          sx={{ mb: 2, '& .MuiInputBase-root': { color: 'var(--text)' } }}
          helperText="Вставь ссылку на фото (например из Telegram/Google)" />

        <TextField fullWidth label="Новый пароль" type="password" value={pw}
          onChange={e => setPw(e.target.value)} placeholder="Оставь пустым, если не менять"
          sx={{ mb: 3, '& .MuiInputBase-root': { color: 'var(--text)' } }} />

        <Button variant="contained" startIcon={<SaveIcon />} onClick={save} fullWidth
          sx={{ background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)', fontWeight: 700, py: 1.2 }}>
          Сохранить
        </Button>
      </Paper>

      {err && <Alert severity="error" sx={{ mt: 2 }}>{err}</Alert>}

      <Snackbar open={!!snack} autoHideDuration={3000} onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success">{snack}</Alert>
      </Snackbar>
    </Box>
  );
}