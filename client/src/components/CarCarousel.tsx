import { useState } from 'react';
import { Box, Chip, IconButton } from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { getCarIconColor } from '../data/vehicles';

export default function CarCarousel({ photos, color, onOpen }: { photos: string[]; color: string; onOpen: (i: number) => void }) {
  const [i, setI] = useState(0);
  const [bad, setBad] = useState<Record<number, boolean>>({});
  const n = photos.length;
  const go = (d: number) => setI(x => (n ? (x + d + n) % n : 0));
  return (
    <Box>
      <Box tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        }}
        sx={{
          position: 'relative', overflow: 'hidden', borderRadius: 4,
          height: { xs: 260, sm: 380, md: 460 }, bgcolor: color,
          border: '1px solid var(--border-2)',
        }}>
        <Box sx={{ display: 'flex', height: '100%', transform: 'translateX(-' + i * 100 + '%)', transition: 'transform .5s' }}>
          {(n ? photos : [null]).map((_, k) => (
            <Box key={k} sx={{ width: '100%', height: '100%', flexShrink: 0 }}>
              {bad[k] || !photos[k] ? (
                <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: color }}>
                  <DirectionsCarIcon sx={{ fontSize: 120, color: getCarIconColor(color) }} />
                </Box>
              ) : (
                <Box component="img" src={photos[k]} alt=""
                  onError={() => setBad(b => ({ ...b, [k]: true }))}
                  onClick={() => onOpen(k)}
                  sx={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'zoom-in', display: 'block' }} />
              )}
            </Box>
          ))}
        </Box>
        {n > 1 && (
          <>
            <IconButton onClick={() => go(-1)}
              sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', bgcolor: 'rgba(255,255,255,0.88)', '&:hover': { bgcolor: '#fff' } }}>
              <ChevronLeftIcon />
            </IconButton>
            <IconButton onClick={() => go(1)}
              sx={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', bgcolor: 'rgba(255,255,255,0.88)', '&:hover': { bgcolor: '#fff' } }}>
              <ChevronRightIcon />
            </IconButton>
            <Chip label={(i + 1) + ' / ' + n} size="small"
              sx={{ position: 'absolute', top: 12, right: 12, bgcolor: 'var(--scrim)', color: '#fff', fontWeight: 700 }} />
          </>
        )}
      </Box>
      {n > 1 && (
        <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', mt: 1.5, pb: 0.5 }}>
          {photos.map((p, k) => (
            <Box key={p + k} component="button" onClick={() => setI(k)}
              sx={{
                p: 0, flexShrink: 0, width: 92, height: 64, borderRadius: 2, overflow: 'hidden',
                cursor: 'pointer', border: '2px solid', borderColor: k === i ? '#2E6BFF' : 'transparent',
                opacity: k === i ? 1 : 0.7, bgcolor: color, '&:hover': { opacity: 1 },
              }}>
              <Box component="img" src={p} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}