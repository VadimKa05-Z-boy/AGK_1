import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, TextField, MenuItem, Button, Alert, InputAdornment, IconButton } from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LoginIcon from '@mui/icons-material/Login';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { useAuth } from '../auth/AuthContext';

const field = {
  mb: 2,
  '& .MuiInputBase-root': { color: 'var(--text)' },
  '& .MuiInputLabel-root': { color: 'var(--text-2)' },
};

export default function LoginPage() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [role, setRole] = useState('WORKER');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null); setInfo(null); setBusy(true);
    try {
      if (mode === 'login') {
        await login(name.trim(), pw);
        nav('/catalog');
      } else {
        await register(name.trim(), role, pw);
        setInfo('Заявка отправлена. Администратор подтвердит доступ и при необходимости выдаст роль админа.');
        setMode('login'); setPw('');
      }
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Ошибка');
    } finally { setBusy(false); }
  };

  return (
    <Box sx={{
      minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, bgcolor: 'var(--bg)',
      backgroundImage: 'radial-gradient(800px 400px at 20% 0%, rgba(46,107,255,0.22), transparent 60%), radial-gradient(700px 400px at 90% 90%, rgba(123,63,242,0.2), transparent 60%)',
    }}>
      <Paper elevation={0} sx={{
        width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 }, borderRadius: 4,
        bgcolor: 'var(--panel)', border: '1px solid var(--border-2)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Box sx={{
            width: 38, height: 38, borderRadius: 2, display: 'grid', placeItems: 'center',
            background: 'linear-gradient(135deg,#2E6BFF,#7B3FF2)',
          }}>
            <DirectionsCarIcon sx={{ color: '#fff' }} />
          </Box>
          <Typography variant="h5" sx={{ color: 'var(--text)', fontWeight: 900 }}>
            {mode === 'login' ? 'Вход в систему' : 'Регистрация'}
          </Typography>
        </Box>
        <Typography sx={{ color: 'var(--text-2)', fontSize: '0.9rem', mb: 3 }}>
          Достаточно имени — без ФИО и персональных данных.
        </Typography>
        {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}
        {info && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setInfo(null)}>{info}</Alert>}
        <form onSubmit={submit}>
          <TextField fullWidth label="Имя" value={name} onChange={e => setName(e.target.value)} required sx={field} />
          {mode === 'register' && (
            <TextField select fullWidth label="Роль" value={role} onChange={e => setRole(e.target.value)} sx={field}>
              <MenuItem value="WORKER">Работник</MenuItem>
              <MenuItem value="ADMIN">Админ</MenuItem>
            </TextField>
          )}
          <TextField fullWidth label="Пароль" type={show ? 'text' : 'password'} value={pw}
            onChange={e => setPw(e.target.value)} required sx={field}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShow(s => !s)} sx={{ color: 'var(--text-2)' }}>
                    {show ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }} />
          <Button fullWidth type="submit" variant="contained" disabled={busy}
            startIcon={mode === 'login' ? <LoginIcon /> : <PersonAddIcon />}
            sx={{ py: 1.2, fontWeight: 800, borderRadius: 2, background: 'linear-gradient(90deg,#2E6BFF,#7B3FF2)' }}>
            {busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </Button>
        </form>
        <Button fullWidth variant="outlined"
          onClick={() => { setMode(m => m === 'login' ? 'register' : 'login'); setErr(null); setInfo(null); }}
          sx={{ mt: 2, py: 1.1, fontWeight: 700, borderRadius: 2, color: 'var(--link)', borderColor: 'var(--border-2)' }}>
          {mode === 'login' ? 'Создать аккаунт' : 'У меня есть аккаунт'}
        </Button>
        <Typography sx={{ mt: 3, color: 'var(--text-3)', fontSize: '0.78rem', textAlign: 'center' }}>
          Стартовый админ: <b style={{ color: 'var(--link)' }}>admin / admin123</b>
        </Typography>
      </Paper>
    </Box>
  );
}