import { createTheme } from '@mui/material/styles';
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#151A21', contrastText: '#FFB020' },
    secondary: { main: '#FFB020', contrastText: '#151A21' },
    success: { main: '#1FA971' }, info: { main: '#2E6BFF' }, warning: { main: '#FFB020' }, error: { main: '#E5484D' },
    background: { default: '#F2F3EF', paper: '#FFFFFF' },
    text: { primary: '#141A22', secondary: '#5B6472' },
    divider: 'rgba(20,26,34,0.1)',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: "'Manrope', system-ui, sans-serif",
    h4: { fontWeight: 800, letterSpacing: '-0.02em' }, h5: { fontWeight: 800 }, h6: { fontWeight: 700 },
    subtitle2: { fontWeight: 700 }, button: { fontWeight: 700, textTransform: 'none' }, caption: { color: '#5B6472' },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: 'rgba(20,26,34,0.12)' } } },
    MuiButton: { styleOverrides: { root: { borderRadius: 10 }, containedPrimary: { boxShadow: '0 6px 16px rgba(21,26,33,0.25)' } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 700 } } },
    MuiTooltip: { styleOverrides: { tooltip: { background: '#151A21', fontWeight: 600 } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 800, color: '#5B6472', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em' } } },
  },
});
