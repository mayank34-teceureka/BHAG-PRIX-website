export interface ChapterMeta {
  index: string;
  id: string;
  name: string;
  hudLabel: string;
  scrollStart: number;
  scrollEnd: number;
}

export const RACE_DATE_ISO = '2027-02-21T15:00:00+05:30';
export const RACE_DATE_SHORT = '21.02.2027';
export const VENUE_NAME = 'JLN STADIUM';
export const CITY_NAME = 'NEW DELHI';
export const COORDINATES = '28.5828 N, 77.2344 E';
export const TICKETS_URL = 'https://www.district.in/events/bhag-prix-buy-tickets';
export const INSTAGRAM_URL = 'https://www.instagram.com/bhagprix/';

export const CHAPTERS: ChapterMeta[] = [
  { index: '00', id: 'hero', name: 'HERO / NOTIFY', hudLabel: '00 / HERO', scrollStart: 0.0, scrollEnd: 0.1 },
  { index: '01', id: 'manifesto', name: 'MANIFESTO', hudLabel: '01 / MANIFESTO', scrollStart: 0.1, scrollEnd: 0.2 },
  { index: '02', id: 'arena', name: 'THE ARENA', hudLabel: '02 / THE ARENA', scrollStart: 0.2, scrollEnd: 0.34 },
  { index: '03', id: 'format', name: 'ON TRACK / FORMAT', hudLabel: '03 / FORMAT', scrollStart: 0.34, scrollEnd: 0.5 },
  { index: '04', id: 'grid', name: 'THE GRID', hudLabel: '04 / THE GRID', scrollStart: 0.5, scrollEnd: 0.68 },
  { index: '05', id: 'archive', name: 'GRID ARCHIVE', hudLabel: '05 / ARCHIVE', scrollStart: 0.68, scrollEnd: 0.78 },
  { index: '06', id: 'offtrack', name: 'OFF TRACK', hudLabel: '06 / OFF TRACK', scrollStart: 0.78, scrollEnd: 0.86 },
  { index: '07', id: 'kit', name: 'KIT / TICKETS', hudLabel: '07 / KIT + PASS', scrollStart: 0.86, scrollEnd: 0.91 },
  { index: '08', id: 'partners', name: 'PARTNERS', hudLabel: '08 / PARTNERS', scrollStart: 0.91, scrollEnd: 0.95 },
  { index: '09', id: 'lightsout', name: 'LIGHTS OUT', hudLabel: '09 / LIGHTS OUT', scrollStart: 0.95, scrollEnd: 1.0 },
];

export const FORMAT_STATS = [
  { code: 'STG-01', value: '5K', label: 'QUALIFIER HEAT', detail: '5 × 1 KM LAPS AROUND JLN' },
  { code: 'CUT-02', value: 'P100', label: 'CUTOFF GRID', detail: '100 MEN · 100 WOMEN ADVANCE' },
  { code: 'FIN-03', value: '1 MI', label: 'NIGHT FINAL', detail: 'SAFETY-CAR ROLLING START' },
  { code: 'AFT-04', value: '22:00', label: 'LIGHTS OUT', detail: 'LIVE ARTIST · SAUNA · ICE BATH' },
];

export const KIT_TIERS = [
  {
    id: 'spectator',
    code: 'TIER 01',
    name: 'STANDS PASS',
    price: '₹1,499',
    tag: '5,000 IN THE STANDS',
    perks: ['Stadium bowl access', 'Trackside DJ & live artist set', 'Food & beer garden zone', 'KINETIC PRIX event wristband'],
    cta: 'NOTIFY FOR STANDS',
    recommended: false,
  },
  {
    id: 'racer',
    code: 'TIER 02',
    name: 'RACER ENTRY',
    price: '₹3,999',
    tag: 'RECOMMENDED · GRID ELIGIBLE',
    perks: ['5K qualifier heat slot', 'Top-100 1-mile final qualification', 'Official timing chip & bib', 'Recovery zone: sauna & ice bath', 'Driver card verified badge'],
    cta: 'CLAIM ENTRY',
    recommended: true,
  },
  {
    id: 'paddock',
    code: 'TIER 03',
    name: 'PADDOCK + KIT',
    price: '₹10,000',
    tag: 'LIMITED DROP · FULL ACCESS',
    perks: ['Priority qualifier wave', 'KINETIC PRIX Race Tee + Bib + Sticker Pack', 'Paddock Club lounge & viewing deck', 'Fast-track afterparty entry'],
    cta: 'RESERVE PADDOCK',
    recommended: false,
  },
];

export const OFFTRACK_ITEMS = [
  {
    id: 'ot-01',
    code: 'REEL 01',
    title: 'FIVE RED LIGHTS',
    caption: 'INDIA’S FIRST NIGHT STADIUM RACE',
    img: '/assets/images/ontrack-start.png',
  },
  {
    id: 'ot-02',
    code: 'REEL 02',
    title: 'AFTER THE FLAG',
    caption: 'LIVE SET · BEER GARDEN · SAUNAS',
    img: '/assets/images/reel-crowd.jpg',
  },
  {
    id: 'ot-03',
    code: 'REEL 03',
    title: 'THE TUNNEL WALK',
    caption: 'TOP 100 MEN · TOP 100 WOMEN',
    img: '/assets/images/reel-tunnel.jpg',
  },
  {
    id: 'ot-04',
    code: 'REEL 04',
    title: 'NEHRU TO JLN',
    caption: '1,100+ RUNNERS EVERY SUNDAY',
    img: '/assets/images/offtrack-02.png',
  },
];

export const PARTNER_CLUBS = [
  'THE KINETIC CLUB',
  'MUMBAI MILES MOSHPIT',
  'KINETIC BLR',
  'DELHI PACE DEPT',
];

export const PARTNER_SPONSORS = [
  'DISTRICT',
  'PUMA RUNNING',
  'LIQUID I.V.',
  'JLN STADIUM',
];
