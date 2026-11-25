export interface VehicleItem {
  id: string;
  model: string;
  option: string;
  equipment: string;
  vin: string;
  statusSap: string;
  status: string;
  location: string;
  mileage: number;
  scheduleNumber: string;
  history: string;
  comments: string;
  archive: boolean;
  color: string;
}

export const INITIAL_VEHICLES: VehicleItem[] = [
  { id: '1', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234567', statusSap: 'DRV', status: 'НЗП', location: 'Республика Беларусь / испытания', mileage: 15, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#ffffff' },
  { id: '2', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234568', statusSap: 'DRV', status: 'НЗП', location: 'НАМИ / испытания', mileage: 3002, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#ee0606' },
  { id: '3', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234569', statusSap: 'DRV', status: 'НЗП', location: 'НАМИ / испытания', mileage: 15, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#aec1ff' },
  { id: '4', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234570', statusSap: 'DRV', status: 'НЗП', location: 'Бронницы / испытания', mileage: 0, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#070707' },
  { id: '5', model: 'Omoda C5', option: '1.5 turbo QQQQ1Q11Q 626QQQ FWD', equipment: 'Ultimate', vin: 'XTA21099081234571', statusSap: 'DRV', status: 'НЗП', location: 'Калуга / наша парковка', mileage: 0, scheduleNumber: '', history: 'Автомобиль получен с линии и поставлен на парковку QC.', comments: 'Имеет повреждения на крышке багажника(не критично); Бланк проверки пройден; На испытания в Беларусь', archive: false, color: '#2eeb15' },
];

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  'НЗП': { label: 'НЗП', color: '#2E6BFF', bg: 'rgba(46,107,255,0.1)' },
  'В работе': { label: 'В работе', color: '#1FA971', bg: 'rgba(31,169,113,0.1)' },
  'Списан': { label: 'Списан', color: '#8A94A6', bg: 'rgba(138,148,166,0.1)' },
};

// Безопасное получение статуса: если в Excel приедет новый код — не упадёт
export const getStatus = (status: string) =>
  STATUS_CONFIG[status] || { label: status, color: '#8A94A6', bg: 'rgba(138,148,166,0.1)' };

// Цвет иконки на цветной плашке: на белом фоне иконка должна быть тёмной
export const getCarIconColor = (color: string) =>
  ['#ffffff', '#fff', '#ffffff00'].includes(color.toLowerCase())
    ? 'rgba(0,0,0,0.12)'
    : 'rgba(255,255,255,0.3)';