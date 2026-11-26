export const COLOR_HEX: Record<string, string> = {
  'белый': '#ffffff', 'чёрный': '#070707', 'красный': '#ee0606',
  'синий': '#2E6BFF', 'голубой': '#aec1ff', 'зелёный': '#2eeb15',
  'серый': '#8A94A6', 'серебристый': '#C7CBD4', 'жёлтый': '#F5C518',
  'оранжевый': '#FF7A1A', 'коричневый': '#7A4A21', 'бежевый': '#D9C7A7',
  'фиолетовый': '#7B3FF2',
};

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  'НЗП': { label: 'НЗП', color: '#2E6BFF', bg: 'rgba(46,107,255,0.12)' },
  'В работе': { label: 'В работе', color: '#1FA971', bg: 'rgba(31,169,113,0.12)' },
  'Списан': { label: 'Списан', color: '#8A94A6', bg: 'rgba(138,148,166,0.12)' },
};

export const getStatus = (s: string) =>
  STATUS_CONFIG[s] || { label: s, color: '#8A94A6', bg: 'rgba(138,148,166,0.12)' };

export const getCarIconColor = (c: string) =>
  ['#ffffff', '#fff'].includes(c.toLowerCase()) ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.35)';