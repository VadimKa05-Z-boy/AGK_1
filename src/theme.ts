import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#151A21', contrastText: '#FFB020' },
    secondary: { main: '#FFB020', contrastText: '#151A21' },
    success: { main: '#1FA971' },
    info: { main: '#2E6BFF' },
    warning: { main: '#FFB020' },
    error: { main: '#E5484D' },
    background: { default: '#F2F3EF', paper: '#FFFFFF' },
    text: { primary: '#141A22', secondary: '#5B6472' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: "'Manrope', system-ui, sans-serif",
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h6: { fontWeight: 700 },
    button: { fontWeight: 700, textTransform: 'none' },
  },
});