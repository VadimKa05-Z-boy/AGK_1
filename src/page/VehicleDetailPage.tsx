import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Chip, Button, Grid, Divider, Alert, Tabs, Tab, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Menu, MenuItem,
  Snackbar, Tooltip, GlobalStyles,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import InventoryIcon from '@mui/icons-material/Inventory';
import HistoryIcon from '@mui/icons-material/History';
import CommentIcon from '@mui/icons-material/Comment';
import EventNoteIcon from '@mui/icons-material/EventNote';
import ImageIcon from '@mui/icons-material/Image';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadIcon from '@mui/icons-material/Download';
import TableChartIcon from '@mui/icons-material/TableChart';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import SortIcon from '@mui/icons-material/Sort';
import { INITIAL_VEHICLES, STATUS_CONFIG, getStatus, getCarIconColor } from '../data/vehicles';
import type { VehicleEntry, VehicleAttachment } from '../data/vehicles';

type JournalTab = 'comments' | 'media' | 'history';
type Viewer = { photos: string[]; index: number } | null;
type EditDraft = { location: string; mileage: string; equipment: string; scheduleNumber: string; option: string };

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const formatBytes = (n?: number) => {
  if (!n && n !== 0) return '';
  if (n < 1024) return `${n} Б`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} КБ`;
  return `${(n / 1048576).toFixed(1)} МБ`;
};

/* ---------- Карусель фото автомобиля ---------- */
function Carousel({ photos, color, onOpen }: { photos: string[]; color: string; onOpen: (i: number) => void }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const touchX = useRef<number | null>(null);
  const thumbsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const count = photos.length;
  const go = (d: number) => setIndex((i) => (count ? (i + d + count) % count : 0));

  useEffect(() => {
    thumbsRef.current[index]?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }, [index]);

  const slide = (i: number) =>
    failed[i] || !photos[i] ? (
      <Box sx={{ width: '100%', height: '100%', bgcolor: color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <DirectionsCarIcon sx={{ fontSize: 120, color: getCarIconColor(color) }} />
      </Box>
    ) : (
      <Box
        component="img"
        src={photos[i]}
        alt={`Фото автомобиля ${i + 1}`}
        onError={() => setFailed((f) => ({ ...f, [i]: true }))}
        onClick={() => onOpen(i)}
        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', cursor: 'zoom-in' }}
      />
    );

  return (
    <Box>
      <Box
        tabIndex={0}
        role="region"
        aria-label="Фотографии автомобиля"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
        sx={{
          position: 'relative', overflow: 'hidden', borderRadius: 4,
          height: { xs: 260, sm: 380, md: 460 }, bgcolor: color,
          border: '1px solid', borderColor: 'divider',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main', outlineOffset: 2 },
        }}
      >
        <Box sx={{ display: 'flex', height: '100%', transform: `translateX(-${index * 100}%)`, transition: 'transform .5s cubic-bezier(.22,.61,.36,1)' }}>
          {(count ? photos : [null]).map((_, i) => (
            <Box key={i} sx={{ width: '100%', height: '100%', flexShrink: 0 }}>{slide(i)}</Box>
          ))}
        </Box>

        {count > 1 && (
          <>
            <IconButton aria-label="Предыдущее фото" onClick={() => go(-1)}
              sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', bgcolor: 'rgba(255,255,255,0.88)', boxShadow: 2, '&:hover': { bgcolor: '#fff' } }}>
              <ChevronLeftIcon />
            </IconButton>
            <IconButton aria-label="Следующее фото" onClick={() => go(1)}
              sx={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', bgcolor: 'rgba(255,255,255,0.88)', boxShadow: 2, '&:hover': { bgcolor: '#fff' } }}>
              <ChevronRightIcon />
            </IconButton>
            <Chip label={`${index + 1} / ${count}`} size="small"
              sx={{ position: 'absolute', top: 12, right: 12, bgcolor: 'rgba(10,13,16,0.6)', color: '#fff', fontWeight: 700, backdropFilter: 'blur(4px)' }} />
          </>
        )}
      </Box>

      {count > 1 && (
        <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', mt: 1.5, pb: 0.5 }}>
          {photos.map((p, i) => (
            <Box
              key={p + i}
              component="button"
              type="button"
              ref={(el: HTMLButtonElement | null) => { thumbsRef.current[i] = el; }}
              onClick={() => setIndex(i)}
              aria-label={`Показать фото ${i + 1}`}
              sx={{
                p: 0, flexShrink: 0, width: 92, height: 64, borderRadius: 2, overflow: 'hidden', cursor: 'pointer',
                border: '2px solid', borderColor: i === index ? 'secondary.main' : 'transparent',
                opacity: i === index ? 1 : 0.7, transition: 'opacity .2s, border-color .2s', '&:hover': { opacity: 1 },
                bgcolor: color,
              }}
            >
              {failed[i] ? (
                <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <DirectionsCarIcon sx={{ color: getCarIconColor(color) }} />
                </Box>
              ) : (
                <Box component="img" src={p} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              )}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

/* ---------- Строка характеристики ---------- */
function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1.2, borderBottom: '1px dashed rgba(20,26,34,0.1)', '&:last-child': { borderBottom: 'none' } }}>
      <Box sx={{ color: 'text.secondary', mt: 0.2 }}>{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>{value || '—'}</Typography>
      </Box>
    </Box>
  );
}

/* ---------- Одна запись журнала ---------- */
function EntryItem({ entry, onImage, onDelete, onEdit }: {
  entry: VehicleEntry;
  onImage: (photos: string[], i: number) => void;
  onDelete: (e: VehicleEntry) => void;
  onEdit: (e: VehicleEntry) => void;
}) {
  const images = entry.attachments.filter((a) => a.kind === 'image');
  const files = entry.attachments.filter((a) => a.kind === 'file');
  const imageUrls = images.map((a) => a.url);

  return (
    <Box sx={{
      mb: 2, p: 2, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider',
      transition: 'border-color .2s, box-shadow .2s',
      '&:hover': { borderColor: 'secondary.main', boxShadow: '0 6px 16px rgba(20,26,34,0.06)' },
      '&:hover .entry-actions, &:focus-within .entry-actions': { opacity: 1 },
    }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: entry.kind === 'history' ? 'text.secondary' : 'primary.main' }} noWrap>
            {entry.author}
          </Typography>
          {entry.source === 'excel' && (
            <Chip size="small" icon={<TableChartIcon sx={{ fontSize: 14 }} />} label="из Excel"
              sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, bgcolor: 'rgba(46,107,255,0.1)', color: '#2E6BFF' }} />
          )}
          {entry.source === 'system' && (
            <Chip size="small" label="авто" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }} />
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {entry.source === 'manual' && (
            <Box className="entry-actions" sx={{ display: 'flex', opacity: 0, transition: 'opacity .2s' }}>
              <Tooltip title="Редактировать текст">
                <IconButton size="small" aria-label="Редактировать запись" onClick={() => onEdit(entry)}><EditIcon sx={{ fontSize: 16 }} /></IconButton>
              </Tooltip>
              <Tooltip title="Удалить запись">
                <IconButton size="small" aria-label="Удалить запись" onClick={() => onDelete(entry)} sx={{ '&:hover': { color: 'error.main' } }}>
                  <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{formatDate(entry.createdAt)}</Typography>
        </Box>
      </Box>

      <Typography variant="body2" sx={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', mb: images.length || files.length ? 2 : 0 }}>
        {entry.text}
      </Typography>

      {(images.length > 0 || files.length > 0) && (
        <Box sx={{ borderTop: '1px dashed', borderColor: 'divider', pt: 1.5 }}>
          {images.length > 0 && (
            <>
              <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1, color: 'text.secondary', fontWeight: 600 }}>
                <ImageIcon sx={{ fontSize: 16 }} /> Фото ({images.length})
              </Typography>
              <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1, mb: files.length ? 1.5 : 0 }}>
                {images.map((a, i) => (
                  <Box key={a.id} component="img" src={a.url} alt={a.name} onClick={() => onImage(imageUrls, i)}
                    sx={{
                      width: 96, height: 96, flexShrink: 0, borderRadius: 2, objectFit: 'cover',
                      border: '1px solid', borderColor: 'divider', cursor: 'zoom-in',
                      transition: 'transform .2s, border-color .2s',
                      '&:hover': { transform: 'scale(1.05)', borderColor: 'secondary.main' },
                    }} />
                ))}
              </Box>
            </>
          )}
          {files.length > 0 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, alignItems: 'flex-start' }}>
              {files.map((a) => (
                <Box key={a.id} component="a" href={a.url} download={a.name} sx={{ textDecoration: 'none', maxWidth: '100%' }}>
                  <Chip
                    clickable
                    icon={<InsertDriveFileIcon sx={{ fontSize: 16 }} />}
                    label={`${a.name}${a.size ? ` · ${formatBytes(a.size)}` : ''}`}
                    sx={{ maxWidth: '100%', fontWeight: 600, bgcolor: 'rgba(255,171,0,0.1)', color: '#8a5a00', '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
                  />
                </Box>
              ))}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

/* ---------- Страница ---------- */
export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const vehicle = INITIAL_VEHICLES.find((v) => v.id === id);

  const [entries, setEntries] = useState<VehicleEntry[]>(vehicle?.entries ?? []);
  const [tab, setTab] = useState<JournalTab>('comments');
  const [sortDesc, setSortDesc] = useState(true);
  const [infoTab, setInfoTab] = useState<'about' | 'specs'>('about');
  const [viewer, setViewer] = useState<Viewer>(null);
  const [statusAnchor, setStatusAnchor] = useState<HTMLElement | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editDraft, setEditDraft] = useState<EditDraft>({ location: '', mileage: '', equipment: '', scheduleNumber: '', option: '' });
  const [editingEntry, setEditingEntry] = useState<VehicleEntry | null>(null);
  const [editEntryText, setEditEntryText] = useState('');
  const [snack, setSnack] = useState<{ msg: string; undo?: boolean } | null>(null);
  const trashRef = useRef<{ entry: VehicleEntry; index: number } | null>(null);

  const [draftText, setDraftText] = useState('');
  const [draftAtt, setDraftAtt] = useState<VehicleAttachment[]>([]);
  const photoRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setEntries(vehicle?.entries ?? []); }, [vehicle]);

  useEffect(() => {
    if (editOpen && vehicle) {
      setEditDraft({
        location: vehicle.location, mileage: String(vehicle.mileage),
        equipment: vehicle.equipment, scheduleNumber: vehicle.scheduleNumber, option: vehicle.option,
      });
    }
  }, [editOpen, vehicle]);

  useEffect(() => {
    if (!viewer) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setViewer((v) => v && { ...v, index: (v.index + 1) % v.photos.length });
      if (e.key === 'ArrowLeft') setViewer((v) => v && { ...v, index: (v.index - 1 + v.photos.length) % v.photos.length });
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [viewer]);

  const counts = useMemo(() => ({
    comments: entries.filter((e) => e.kind === 'comment').length,
    media: entries.filter((e) => e.attachments.length > 0).length,
    history: entries.filter((e) => e.kind === 'history').length,
  }), [entries]);

  const visibleEntries = useMemo(() => {
    const filtered = entries.filter((e) => {
      if (tab === 'media') return e.attachments.length > 0;
      if (tab === 'history') return e.kind === 'history';
      return e.kind === 'comment';
    });
    return [...filtered].sort((a, b) => sortDesc ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt));
  }, [entries, tab, sortDesc]);

  const commit = (next: VehicleEntry[]) => {
    if (vehicle) vehicle.entries = next;
    setEntries(next);
  };

  const closeSnack = () => { setSnack(null); trashRef.current = null; };

  const undoDelete = () => {
    const t = trashRef.current;
    if (!t) return;
    const next = [...entries];
    next.splice(Math.min(t.index, next.length), 0, t.entry);
    commit(next);
    trashRef.current = null;
    setSnack(null);
  };

  const deleteEntry = (entry: VehicleEntry) => {
    const index = entries.findIndex((e) => e.id === entry.id);
    commit(entries.filter((e) => e.id !== entry.id));
    trashRef.current = { entry, index };
    setSnack({ msg: 'Запись удалена', undo: true });
  };

  const handleFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const added: VehicleAttachment[] = files.map((f, i) => ({
      id: `draft-${Date.now()}-${i}`,
      kind: f.type.startsWith('image/') ? 'image' : 'file',
      name: f.name,
      url: URL.createObjectURL(f),
      size: f.size,
    }));
    setDraftAtt((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const removeDraft = (att: VehicleAttachment) => {
    if (att.url.startsWith('blob:')) URL.revokeObjectURL(att.url);
    setDraftAtt((prev) => prev.filter((a) => a.id !== att.id));
  };

  const addEntry = () => {
    if (!vehicle || (!draftText.trim() && draftAtt.length === 0)) return;
    const entry: VehicleEntry = {
      id: `${vehicle.id}-${Date.now()}`,
      kind: 'comment',
      source: 'manual',
      text: draftText.trim() || 'Вложения без описания',
      author: 'Вы',
      createdAt: new Date().toISOString(),
      attachments: draftAtt,
    };
    commit([entry, ...entries]);
    setDraftText('');
    setDraftAtt([]);
    setTab('comments');
    setSnack({ msg: 'Запись добавлена' });
  };

  const changeStatus = (next: string) => {
    setStatusAnchor(null);
    if (!vehicle || next === vehicle.status) return;
    const old = vehicle.status;
    vehicle.status = next;
    const hist: VehicleEntry = {
      id: `${vehicle.id}-h-${Date.now()}`, kind: 'history', source: 'system',
      text: `Статус изменён: «${old}» → «${next}».`, author: 'Система',
      createdAt: new Date().toISOString(), attachments: [],
    };
    commit([hist, ...entries]);
    setSnack({ msg: `Статус: ${old} → ${next}` });
  };

  const saveVehicle = () => {
    if (!vehicle) return;
    const changes: string[] = [];
    const mileage = parseInt(editDraft.mileage, 10);
    if (editDraft.location !== vehicle.location) changes.push(`местоположение: «${vehicle.location}» → «${editDraft.location}»`);
    if (!Number.isNaN(mileage) && mileage !== vehicle.mileage) changes.push(`пробег: ${vehicle.mileage} → ${mileage} км`);
    if (editDraft.equipment !== vehicle.equipment) changes.push(`комплектация: «${vehicle.equipment}» → «${editDraft.equipment}»`);
    if (editDraft.scheduleNumber !== vehicle.scheduleNumber) changes.push(`номер расписания: «${vehicle.scheduleNumber || '—'}» → «${editDraft.scheduleNumber || '—'}»`);
    if (editDraft.option !== vehicle.option) changes.push('опция обновлена');
    vehicle.location = editDraft.location;
    if (!Number.isNaN(mileage)) vehicle.mileage = mileage;
    vehicle.equipment = editDraft.equipment;
    vehicle.scheduleNumber = editDraft.scheduleNumber;
    vehicle.option = editDraft.option;
    if (changes.length) {
      const hist: VehicleEntry = {
        id: `${vehicle.id}-h-${Date.now()}`, kind: 'history', source: 'system',
        text: `Изменены данные: ${changes.join('; ')}.`, author: 'Система',
        createdAt: new Date().toISOString(), attachments: [],
      };
      commit([hist, ...entries]);
      setSnack({ msg: 'Данные обновлены' });
    } else {
      setSnack({ msg: 'Изменений нет' });
    }
    setEditOpen(false);
  };

  const saveEntryText = () => {
    if (!editingEntry) return;
    commit(entries.map((e) => e.id === editingEntry.id ? { ...e, text: editEntryText.trim() || e.text } : e));
    setEditingEntry(null);
    setSnack({ msg: 'Запись обновлена' });
  };

  const copyVin = async () => {
    if (!vehicle) return;
    try {
      await navigator.clipboard.writeText(vehicle.vin);
      setSnack({ msg: 'VIN скопирован' });
    } catch {
      setSnack({ msg: 'Не удалось скопировать VIN' });
    }
  };

  if (!vehicle) {
    return (
      <Box sx={{ maxWidth: 900, mx: 'auto', p: 2 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Автомобиль с id «{id}» не найден. Возможно, он был удалён или ссылка устарела.
        </Alert>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/catalog')}>Вернуться в каталог</Button>
      </Box>
    );
  }

  const status = getStatus(vehicle.status);
  const draftImages = draftAtt.filter((a) => a.kind === 'image');
  const draftFiles = draftAtt.filter((a) => a.kind === 'file');

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', p: 2 }}>
      <GlobalStyles styles={{
        '*::-webkit-scrollbar': { width: 10, height: 8 },
        '*::-webkit-scrollbar-track': { background: 'rgba(20,26,34,0.05)', borderRadius: 8 },
        '*::-webkit-scrollbar-thumb': { background: 'rgba(46,107,255,0.35)', borderRadius: 8, border: '2px solid transparent', backgroundClip: 'content-box' },
        '*::-webkit-scrollbar-thumb:hover': { background: 'rgba(46,107,255,0.6)', backgroundClip: 'content-box' },
        '*': { scrollbarWidth: 'thin', scrollbarColor: 'rgba(46,107,255,0.45) rgba(20,26,34,0.06)' },
        '::selection': { background: 'rgba(46,107,255,0.25)' },
      }} />

      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/catalog')} sx={{ mb: 2, fontWeight: 700 }}>К каталогу</Button>

      <Grid container spacing={3}>
        {/* Карусель фото */}
        <Grid item xs={12} md={7}>
          <Carousel key={vehicle.id} photos={vehicle.photos} color={vehicle.color} onOpen={(i) => setViewer({ photos: vehicle.photos, index: i })} />
        </Grid>

        {/* Инфо-панель: О машине / Характеристики */}
        <Grid item xs={12} md={5}>
          <Paper variant="outlined" sx={{ borderRadius: 4, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Tabs value={infoTab} onChange={(_, v) => setInfoTab(v)} variant="fullWidth" sx={{ borderBottom: '1px solid', borderColor: 'divider', minHeight: 48 }}>
              <Tab value="about" label="О машине" sx={{ minHeight: 48, fontWeight: 800 }} />
              <Tab value="specs" label="Характеристики" sx={{ minHeight: 48, fontWeight: 800 }} />
            </Tabs>

            <Box sx={{ p: { xs: 2.5, md: 3 }, overflowY: 'auto', flexGrow: 1 }}>
              {infoTab === 'about' ? (
                <>
                  <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', mb: 0.5 }}>{vehicle.model}</Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>{vehicle.equipment} · {vehicle.option}</Typography>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    <Chip label={status.label} sx={{ bgcolor: status.bg, color: status.color, fontWeight: 800, border: `1px solid ${status.color}55` }} />
                    {vehicle.archive && <Chip label="В архиве" sx={{ bgcolor: 'rgba(138,148,166,0.2)', color: '#5B6472', fontWeight: 700 }} />}
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1, mb: 2.5, borderRadius: 2, bgcolor: 'action.hover', border: '1px solid', borderColor: 'divider' }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 700 }}>VIN</Typography>
                      <Typography variant="body2" className="fh-mono" sx={{ fontWeight: 700, wordBreak: 'break-all' }}>{vehicle.vin}</Typography>
                    </Box>
                    <Tooltip title="Скопировать VIN">
                      <IconButton size="small" aria-label="Скопировать VIN" onClick={copyVin}><ContentCopyIcon sx={{ fontSize: 18 }} /></IconButton>
                    </Tooltip>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button variant="contained" color="secondary" startIcon={<SwapVertIcon />} onClick={(e) => setStatusAnchor(e.currentTarget)}>
                      Сменить статус
                    </Button>
                    <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}>Редактировать</Button>
                  </Box>
                  <Menu anchorEl={statusAnchor} open={!!statusAnchor} onClose={() => setStatusAnchor(null)}>
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                      <MenuItem key={key} selected={key === vehicle.status} onClick={() => changeStatus(key)}>
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: cfg.color, mr: 1.5 }} />
                        {cfg.label}
                      </MenuItem>
                    ))}
                  </Menu>
                </>
              ) : (
                <>
                  <Typography variant="h6" sx={{ mb: 1 }}>Характеристики</Typography>
                  <Divider sx={{ mb: 1 }} />
                  <Fact icon={<LocationOnIcon fontSize="small" />} label="Местоположение" value={vehicle.location} />
                  <Fact icon={<SpeedIcon fontSize="small" />} label="Пробег" value={`${vehicle.mileage.toLocaleString('ru-RU')} км`} />
                  <Fact icon={<InventoryIcon fontSize="small" />} label="Комплектация" value={vehicle.equipment} />
                  <Fact icon={<DirectionsCarIcon fontSize="small" />} label="Опция" value={vehicle.option} />
                  <Fact icon={<EventNoteIcon fontSize="small" />} label="Номер расписания" value={vehicle.scheduleNumber} />
                  <Fact icon={<DirectionsCarIcon fontSize="small" />} label="Статус SAP" value={vehicle.statusSap} />
                  <Fact
                    icon={<Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: vehicle.color, border: '1px solid', borderColor: 'divider' }} />}
                    label="Цвет кузова"
                    value={vehicle.colorName ? `${vehicle.colorName} · ${vehicle.color}` : vehicle.color}
                  />
                  <Fact icon={<InventoryIcon fontSize="small" />} label="В архиве" value={vehicle.archive ? 'Да' : 'Нет'} />
                </>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Журнал на всю ширину */}
        <Grid item xs={12}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1, flexWrap: 'wrap' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {tab === 'history' ? <HistoryIcon color="action" /> : tab === 'media' ? <ImageIcon color="action" /> : <CommentIcon color="action" />}
                <Typography variant="h6">Журнал автомобиля</Typography>
              </Box>
              <Tooltip title={sortDesc ? 'Сначала новые' : 'Сначала старые'}>
                <IconButton aria-label="Порядок сортировки" onClick={() => setSortDesc((s) => !s)} sx={{ transform: sortDesc ? 'none' : 'scaleY(-1)' }}>
                  <SortIcon />
                </IconButton>
              </Tooltip>
            </Box>

            <Tabs value={tab} onChange={(_, v) => setTab(v as JournalTab)} variant="fullWidth" sx={{ mb: 2, minHeight: 44 }}>
              <Tab value="comments" label={`Комментарии (${counts.comments})`} sx={{ minHeight: 44, fontWeight: 700 }} />
              <Tab value="media" label={`Фото и файлы (${counts.media})`} sx={{ minHeight: 44, fontWeight: 700 }} />
              <Tab value="history" label={`История (${counts.history})`} sx={{ minHeight: 44, fontWeight: 700 }} />
            </Tabs>

            {tab === 'comments' && (
              <Box sx={{ mb: 2.5, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'action.hover' }}>
                <TextField
                  fullWidth multiline minRows={2} size="small"
                  placeholder="Что изменилось? Например: обновлена оптика, заменено стекло…"
                  value={draftText} onChange={(e) => setDraftText(e.target.value)}
                  sx={{ mb: 1.5, bgcolor: 'background.paper' }}
                />

                {(draftImages.length > 0 || draftFiles.length > 0) && (
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 1.5 }}>
                    {draftImages.map((a) => (
                      <Box key={a.id} sx={{ position: 'relative', width: 72, height: 72 }}>
                        <Box component="img" src={a.url} alt={a.name} sx={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }} />
                        <IconButton size="small" aria-label={`Убрать ${a.name}`} onClick={() => removeDraft(a)}
                          sx={{ position: 'absolute', top: -8, right: -8, width: 22, height: 22, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: 'error.main', color: '#fff' } }}>
                          <CloseIcon sx={{ fontSize: 14 }} />
                        </IconButton>
                      </Box>
                    ))}
                    {draftFiles.map((a) => (
                      <Chip key={a.id} icon={<InsertDriveFileIcon sx={{ fontSize: 16 }} />} onDelete={() => removeDraft(a)}
                        label={`${a.name} · ${formatBytes(a.size)}`}
                        sx={{ maxWidth: 260, fontWeight: 600, '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' } }} />
                    ))}
                  </Box>
                )}

                <input ref={photoRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
                <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip" multiple hidden onChange={handleFiles} />
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button size="small" variant="outlined" startIcon={<AddPhotoAlternateIcon />} onClick={() => photoRef.current?.click()}>
                      Фото{draftImages.length ? ` (${draftImages.length})` : ''}
                    </Button>
                    <Button size="small" variant="outlined" startIcon={<AttachFileIcon />} onClick={() => fileRef.current?.click()}>
                      Файл{draftFiles.length ? ` (${draftFiles.length})` : ''}
                    </Button>
                  </Box>
                  <Button size="small" variant="contained" color="secondary" endIcon={<SendIcon />}
                    disabled={!draftText.trim() && draftAtt.length === 0} onClick={addEntry}>
                    Добавить запись
                  </Button>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Изображения и документы (PDF, XLSX, DOC, CSV…). Запись появится в комментариях и во вкладке «Фото и файлы».
                </Typography>
              </Box>
            )}

            {visibleEntries.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
                {tab === 'media' ? <ImageIcon sx={{ fontSize: 44, opacity: 0.3, mb: 1 }} /> : tab === 'history' ? <HistoryIcon sx={{ fontSize: 44, opacity: 0.3, mb: 1 }} /> : <CommentIcon sx={{ fontSize: 44, opacity: 0.3, mb: 1 }} />}
                <Typography variant="body2">
                  {tab === 'media' ? 'Вложений пока нет.' : tab === 'history' ? 'История пока пуста.' : 'Комментариев нет.'}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ maxHeight: 560, overflowY: 'auto', pr: 0.5 }}>
                {visibleEntries.map((entry) => (
                  <EntryItem
                    key={entry.id}
                    entry={entry}
                    onImage={(photos, i) => setViewer({ photos, index: i })}
                    onDelete={deleteEntry}
                    onEdit={(e) => { setEditingEntry(e); setEditEntryText(e.text); }}
                  />
                ))}
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Лайтбокс */}
      <Dialog open={!!viewer} onClose={() => setViewer(null)} maxWidth="lg" PaperProps={{ sx: { bgcolor: '#0B0D10', backgroundImage: 'none' } }}>
        {viewer && (
          <Box sx={{ position: 'relative' }}>
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, zIndex: 2 }}>
              <Chip label={`${viewer.index + 1} / ${viewer.photos.length}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', fontWeight: 700 }} />
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" component="a" href={viewer.photos[viewer.index]} target="_blank" rel="noreferrer" startIcon={<DownloadIcon />} sx={{ color: '#fff' }}>
                  Оригинал
                </Button>
                <IconButton aria-label="Закрыть" onClick={() => setViewer(null)} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
                  <CloseIcon />
                </IconButton>
              </Box>
            </Box>
            {viewer.photos.length > 1 && (
              <>
                <IconButton aria-label="Предыдущее" onClick={() => setViewer((v) => v && { ...v, index: (v.index - 1 + v.photos.length) % v.photos.length })}
                  sx={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', zIndex: 2, color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
                  <ChevronLeftIcon />
                </IconButton>
                <IconButton aria-label="Следующее" onClick={() => setViewer((v) => v && { ...v, index: (v.index + 1) % v.photos.length })}
                  sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', zIndex: 2, color: '#fff', bgcolor: 'rgba(255,255,255,0.12)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
                  <ChevronRightIcon />
                </IconButton>
              </>
            )}
            <Box component="img" src={viewer.photos[viewer.index]} alt="Просмотр фото" sx={{ display: 'block', maxWidth: '90vw', maxHeight: '84vh', objectFit: 'contain', mx: 'auto' }} />
          </Box>
        )}
      </Dialog>

      {/* Редактирование автомобиля */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Редактировать данные</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0 }}>
            <Grid item xs={12}>
              <TextField fullWidth label="Местоположение" value={editDraft.location} onChange={(e) => setEditDraft((d) => ({ ...d, location: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth type="number" label="Пробег, км" value={editDraft.mileage} onChange={(e) => setEditDraft((d) => ({ ...d, mileage: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Комплектация" value={editDraft.equipment} onChange={(e) => setEditDraft((d) => ({ ...d, equipment: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Номер расписания" value={editDraft.scheduleNumber} onChange={(e) => setEditDraft((d) => ({ ...d, scheduleNumber: e.target.value }))} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Опция" value={editDraft.option} onChange={(e) => setEditDraft((d) => ({ ...d, option: e.target.value }))} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button variant="contained" color="secondary" onClick={saveVehicle}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      {/* Редактирование текста записи */}
      <Dialog open={!!editingEntry} onClose={() => setEditingEntry(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Редактировать запись</DialogTitle>
        <DialogContent>
          <TextField fullWidth multiline minRows={4} sx={{ mt: 1 }} value={editEntryText} onChange={(e) => setEditEntryText(e.target.value)} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditingEntry(null)}>Отмена</Button>
          <Button variant="contained" color="secondary" onClick={saveEntryText}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snack} autoHideDuration={5000}
        onClose={(_, reason) => { if (reason !== 'clickaway') closeSnack(); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={closeSnack}
          action={snack?.undo ? <Button color="inherit" size="small" onClick={undoDelete}>Отменить</Button> : undefined}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}