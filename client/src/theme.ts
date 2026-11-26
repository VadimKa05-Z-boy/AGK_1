import { createTheme } from '@mui/material';
import { createContext, useContext } from 'react';

export type Mode = 'dark' | 'light';

export const buildTheme = (mode: Mode) =>
  createTheme({
    palette: {
      mode,
      primary: { main: '#2E6BFF' },
      secondary: { main: '#7B3FF2' },
      success: { main: '#1FA971' },
      warning: { main: '#F5A623' },
      error: { main: '#FF5C5C' },
      background: mode === 'dark'
        ? { default: '#0B0F1A', paper: '#101728' }
        : { default: '#f4f6fb', paper: '#ffffff' },
      text: mode === 'dark'
        ? { primary: '#ffffff', secondary: 'rgba(230,238,255,0.6)' }
        : { primary: '#141a26', secondary: 'rgba(20,26,38,0.65)' },
    },
    shape: { borderRadius: 12 },
  });

export const ThemeModeCtx = createContext<{ mode: Mode; toggle: () => void }>({
  mode: 'dark',
  toggle: () => {},
});
export const useThemeMode = () => useContext(ThemeModeCtx);