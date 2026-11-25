import { useState } from 'react';
import { 
  Box, Typography, Paper, Avatar, TextField, Button, 
  Tabs, Tab, Divider, Alert, Snackbar, Dialog, DialogTitle, 
  DialogContent, DialogActions 
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HistoryIcon from '@mui/icons-material/History';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SecurityIcon from '@mui/icons-material/Security';
import styles from './ProfilePage.module.scss';

interface TabPanelProps { 
  children?: React.ReactNode; 
  index: number; 
  value: number; 
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return value === index ? <Box sx={{ py: 2 }}>{children}</Box> : null;
}

export default function ProfilePage() {
  const [tab, setTab] = useState(0);
  
  // Состояния для редактирования профиля
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  
  const [profile, setProfile] = useState({
    fullName: 'Иванов Иван Иванович', 
    email: 'fleet@corp.local', 
    position: 'Руководитель автопарка',
    department: 'Транспортный отдел', 
    role: 'Администратор', 
    phone: '+7 (999) 123-45-67',
  });

  const [form, setForm] = useState(profile);

  // 👇 НОВЫЕ СОСТОЯНИЯ ДЛЯ СМЕНЫ ПАРОЛЯ
  const [openPasswordDialog, setOpenPasswordDialog] = useState(false);
  const [passwords, setPasswords] = useState({ old: '', new: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);

  // --- Обработчики профиля ---
  const handleEdit = () => { setForm(profile); setEditing(true); };
  const handleSave = () => { setProfile(form); setEditing(false); setSaved(true); setTimeout(() => setSaved(false), 3000); };
  const handleCancel = () => { setForm(profile); setEditing(false); };
  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [field]: e.target.value });
  };

  // --- Обработчики пароля ---
  const handleOpenPasswordDialog = () => {
    setPasswords({ old: '', new: '', confirm: '' });
    setPasswordError('');
    setOpenPasswordDialog(true);
  };

  const handleClosePasswordDialog = () => {
    setOpenPasswordDialog(false);
  };

  const handleSavePassword = () => {
    // Простая валидация
    if (passwords.new.length < 6) {
      setPasswordError('Пароль должен быть не менее 6 символов');
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setPasswordError('Новые пароли не совпадают');
      return;
    }

    // Имитация запроса к бэкенду
    setPasswordError('');
    setPasswordSaved(true);
    setTimeout(() => setPasswordSaved(false), 3000);
    handleClosePasswordDialog();
  };

  const recentActivity = [
    { icon: <DirectionsCarIcon />, title: 'Изменён статус КамАЗ-65115', time: '2 часа назад' },
    { icon: <HistoryIcon />, title: 'Добавлена запись ТО для Toyota Camry', time: '5 часов назад' },
    { icon: <NotificationsIcon />, title: 'Просрочен полис ОСАГО А123ВС777', time: '1 день назад' },
    { icon: <SecurityIcon />, title: 'Вход в систему с нового устройства', time: '3 дня назад' },
  ];

  return (
    <Box className={styles.page}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 800 }}>Профиль пользователя</Typography>

      <Box className={styles.topSection}>
        {/* Левая карточка */}
        <Paper variant="outlined" className={styles.avatarCard}>
          <Avatar className={styles.avatarLarge}>
            {profile.fullName.charAt(0).toUpperCase()}
          </Avatar>
          <Typography className={styles.userName}>{profile.fullName}</Typography>
          <Typography className={styles.userRole}>{profile.role}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            {profile.department}
          </Typography>
        </Paper>

        {/* Правая карточка с вкладками */}
        <Paper variant="outlined" className={styles.contentCard}>
          <Tabs 
            value={tab} 
            onChange={(_, newValue) => setTab(newValue)} 
            className={styles.tabs} 
            variant="scrollable" 
            scrollButtons="auto"
          >
            <Tab label="Основное" />
            <Tab label="Активность" />
            <Tab label="Безопасность" />
          </Tabs>

          {/* Вкладка 0: Основное */}
          <TabPanel value={tab} index={0}>
            <Box className={styles.formGrid}>
              <TextField label="ФИО" value={form.fullName} onChange={handleChange('fullName')} disabled={!editing} fullWidth />
              <TextField label="Email" value={form.email} onChange={handleChange('email')} disabled={!editing} fullWidth />
              <TextField label="Должность" value={form.position} onChange={handleChange('position')} disabled={!editing} fullWidth />
              <TextField label="Отдел" value={form.department} onChange={handleChange('department')} disabled={!editing} fullWidth />
              <TextField label="Телефон" value={form.phone} onChange={handleChange('phone')} disabled={!editing} fullWidth />
            </Box>
            <Box className={styles.formActions}>
              {!editing ? (
                <Button variant="outlined" startIcon={<EditIcon />} onClick={handleEdit}>Редактировать</Button>
              ) : (
                <>
                  <Button variant="outlined" startIcon={<CancelIcon />} onClick={handleCancel}>Отмена</Button>
                  <Button variant="contained" color="secondary" startIcon={<SaveIcon />} onClick={handleSave}>Сохранить</Button>
                </>
              )}
            </Box>
          </TabPanel>

          {/* Вкладка 1: Активность */}
          <TabPanel value={tab} index={1}>
            <Typography className={styles.sectionTitle}>Последние действия</Typography>
            <Box className={styles.activityList}>
              {recentActivity.map((item, idx) => (
                <Box key={idx} className={styles.activityItem}>
                  <Box className={styles.activityIcon}>{item.icon}</Box>
                  <Box className={styles.activityContent}>
                    <Typography className={styles.activityTitle}>{item.title}</Typography>
                    <Typography className={styles.activityTime}>{item.time}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </TabPanel>

          {/* Вкладка 2: Безопасность */}
          <TabPanel value={tab} index={2}>
            <Typography className={styles.sectionTitle}>Безопасность аккаунта</Typography>
            
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Пароль</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Последний раз менялся: 3 месяца назад
              </Typography>
              {/* 👇 ДОБАВЛЕН onClick */}
              <Button variant="outlined" size="small" onClick={handleOpenPasswordDialog}>
                Сменить пароль
              </Button>
            </Box>
            
            <Divider sx={{ my: 2 }} />
            
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Двухфакторная аутентификация</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Дополнительная защита аккаунта
              </Typography>
              <Button variant="outlined" size="small" color="secondary">
                Включить 2FA
              </Button>
            </Box>
          </TabPanel>
        </Paper>
      </Box>

      {/* Уведомление об успешном сохранении профиля */}
      <Snackbar open={saved} autoHideDuration={3000} onClose={() => setSaved(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled">Профиль успешно сохранён</Alert>
      </Snackbar>

      {/* 👇 НОВОЕ: Уведомление об успешной смене пароля */}
      <Snackbar open={passwordSaved} autoHideDuration={3000} onClose={() => setPasswordSaved(false)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled">Пароль успешно изменён</Alert>
      </Snackbar>

      {/* 👇 НОВОЕ: Модальное окно смены пароля */}
      <Dialog open={openPasswordDialog} onClose={handleClosePasswordDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Смена пароля</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField 
              autoFocus
              label="Текущий пароль" 
              type="password" 
              fullWidth 
              value={passwords.old} 
              onChange={(e) => setPasswords({ ...passwords, old: e.target.value })} 
            />
            <TextField 
              label="Новый пароль" 
              type="password" 
              fullWidth 
              value={passwords.new} 
              onChange={(e) => setPasswords({ ...passwords, new: e.target.value })} 
            />
            <TextField 
              label="Подтвердите новый пароль" 
              type="password" 
              fullWidth 
              value={passwords.confirm} 
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} 
              error={!!passwordError}
              helperText={passwordError}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button onClick={handleClosePasswordDialog} color="inherit">Отмена</Button>
          <Button onClick={handleSavePassword} variant="contained" color="secondary">
            Сохранить новый пароль
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
}