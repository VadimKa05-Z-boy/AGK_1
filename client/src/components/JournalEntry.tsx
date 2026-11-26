import { Box, Typography, Chip, IconButton, Tooltip } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TableChartIcon from '@mui/icons-material/TableChart';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import type { EntryDto } from '../api/client';
import { fd, fb } from '../utils/format';

export default function JournalEntry({ entry, canModify, onImage, onDelete }: {
  entry: EntryDto;
  canModify: boolean;
  onImage: (photos: string[], index: number) => void;
  onDelete: (e: EntryDto) => void;
}) {
  const imgs = entry.attachments.filter(a => a.kind === 'image');
  const fils = entry.attachments.filter(a => a.kind === 'file');
  const urls = imgs.map(a => a.url);
  return (
    <Box sx={{
      mb: 2, p: 2, bgcolor: 'var(--panel-2)', borderRadius: 2,
      border: '1px solid var(--border)', '&:hover .ea': { opacity: 1 },
    }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: entry.kind === 'history' ? 'var(--text-2)' : 'var(--link)' }} noWrap>
            {entry.author}
          </Typography>
          {entry.source === 'excel' && (
            <Chip size="small" icon={<TableChartIcon sx={{ fontSize: 14 }} />} label="из Excel"
              sx={{ height: 20, fontSize: '0.68rem', bgcolor: 'rgba(46,107,255,0.15)', color: 'var(--link)' }} />
          )}
          {entry.source === 'system' && (
            <Chip size="small" label="авто" sx={{ height: 20, fontSize: '0.68rem', bgcolor: 'rgba(138,148,166,0.2)', color: '#8A94A6' }} />
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {canModify && (
            <Box className="ea" sx={{ display: 'flex', opacity: 0, transition: 'opacity .2s' }}>
              <Tooltip title="Удалить">
                <IconButton size="small" onClick={() => onDelete(entry)} sx={{ color: '#ff8a8a' }}>
                  <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>
          )}
          <Typography variant="caption" sx={{ color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{fd(entry.createdAt)}</Typography>
        </Box>
      </Box>
      <Typography variant="body2" sx={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', color: 'var(--text)', mb: imgs.length || fils.length ? 2 : 0 }}>
        {entry.text}
      </Typography>
      {(imgs.length > 0 || fils.length > 0) && (
        <Box sx={{ borderTop: '1px dashed var(--border-2)', pt: 1.5 }}>
          {imgs.length > 0 && (
            <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1, mb: fils.length ? 1.5 : 0 }}>
              {imgs.map((a, i) => (
                <Box key={a.id} component="img" src={a.url} alt={a.name} onClick={() => onImage(urls, i)}
                  sx={{
                    width: 96, height: 96, flexShrink: 0, borderRadius: 2, objectFit: 'cover',
                    cursor: 'zoom-in', transition: 'transform .2s', '&:hover': { transform: 'scale(1.05)' },
                  }} />
              ))}
            </Box>
          )}
          {fils.length > 0 && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, alignItems: 'flex-start' }}>
              {fils.map(a => (
                <Box key={a.id} component="a" href={a.url} download={a.name} sx={{ textDecoration: 'none' }}>
                  <Chip clickable icon={<InsertDriveFileIcon sx={{ fontSize: 16 }} />}
                    label={a.name + ' · ' + fb(a.size)}
                    sx={{ bgcolor: 'rgba(245,166,35,0.15)', color: '#b47600', fontWeight: 600 }} />
                </Box>
              ))}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}