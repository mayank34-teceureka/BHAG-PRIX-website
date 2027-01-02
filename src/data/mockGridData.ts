export type GenderGrid = 'men' | 'women';

export interface GridClaim {
  position: number; // 1..100
  gender: GenderGrid;
  name: string;
  handle: string;
  club: string;
  fiveKTime: string; // e.g. "18:42"
  photoUrl?: string;
  claimedAt: string;
  isUser?: boolean;
  // TODO: Connect moderation queue status from backend API
  moderated?: boolean;
}

export interface ClubStanding {
  club: string;
  city: string;
  claims: number;
  weeklyDelta: number;
  topPosition: number;
}

const SAMPLE_PHOTOS = [
  '/assets/images/archive-01.jpg',
  '/assets/images/offtrack-01.png',
  '/assets/images/runner-01.png',
  '/assets/images/runner-02.jpg',
  '/assets/images/kit-01.webp',
  '/assets/images/offtrack-02.png',
];

const SEED_MEN: Array<Omit<GridClaim, 'gender' | 'claimedAt'>> = [
  { position: 1, name: 'Joy Thakur', handle: '@joythakuur', club: 'THE KINETIC CLUB', fiveKTime: '16:12', photoUrl: SAMPLE_PHOTOS[0] },
  { position: 2, name: 'Krishbir Sidana', handle: '@krishbir', club: 'THE KINETIC CLUB', fiveKTime: '16:28', photoUrl: SAMPLE_PHOTOS[4] },
  { position: 3, name: 'Aarav Mehta', handle: '@aaravruns', club: 'DELHI PACE DEPT', fiveKTime: '16:45', photoUrl: SAMPLE_PHOTOS[2] },
  { position: 4, name: 'Kabir Gill', handle: '@kabirgill.run', club: 'THE KINETIC CLUB', fiveKTime: '17:04', photoUrl: SAMPLE_PHOTOS[3] },
  { position: 6, name: 'Rohan Nair', handle: '@rohannair', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '17:21', photoUrl: SAMPLE_PHOTOS[5] },
  { position: 7, name: 'Devansh Rao', handle: '@devanshrao', club: 'KINETIC BLR', fiveKTime: '17:38', photoUrl: SAMPLE_PHOTOS[1] },
  { position: 9, name: 'Vikram Singh', handle: '@vikramruns', club: 'DELHI PACE DEPT', fiveKTime: '17:55', photoUrl: SAMPLE_PHOTOS[2] },
  { position: 11, name: 'Siddharth Verma', handle: '@sidverma', club: 'THE KINETIC CLUB', fiveKTime: '18:08', photoUrl: SAMPLE_PHOTOS[0] },
  { position: 14, name: 'Arjun Malhotra', handle: '@arjun.pace', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '18:24', photoUrl: SAMPLE_PHOTOS[4] },
  { position: 18, name: 'Pranav Iyer', handle: '@pranaviyer', club: 'KINETIC BLR', fiveKTime: '18:49', photoUrl: SAMPLE_PHOTOS[3] },
  { position: 22, name: 'Karan Kapoor', handle: '@karank.run', club: 'THE KINETIC CLUB', fiveKTime: '19:12', photoUrl: SAMPLE_PHOTOS[5] },
  { position: 27, name: 'Zain Siddiqui', handle: '@zainruns', club: 'DELHI PACE DEPT', fiveKTime: '19:33', photoUrl: SAMPLE_PHOTOS[1] },
  { position: 34, name: 'Nikhil Menon', handle: '@nikhilmenon', club: 'KINETIC BLR', fiveKTime: '20:05', photoUrl: SAMPLE_PHOTOS[2] },
  { position: 42, name: 'Yash Khanna', handle: '@yashkhanna', club: 'THE KINETIC CLUB', fiveKTime: '20:41', photoUrl: SAMPLE_PHOTOS[0] },
  { position: 50, name: 'Tushar Jain', handle: '@tusharjain', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '21:18', photoUrl: SAMPLE_PHOTOS[4] },
  { position: 63, name: 'Harshvardhan S.', handle: '@harsh.strava', club: 'DELHI PACE DEPT', fiveKTime: '22:02', photoUrl: SAMPLE_PHOTOS[3] },
  { position: 77, name: 'Kunal Arora', handle: '@kunalarora', club: 'THE KINETIC CLUB', fiveKTime: '22:55', photoUrl: SAMPLE_PHOTOS[5] },
  { position: 88, name: 'Rehan Qureshi', handle: '@rehanq', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '23:30', photoUrl: SAMPLE_PHOTOS[1] },
  { position: 100, name: 'Vedant Sharma', handle: '@vedant.last', club: 'KINETIC BLR', fiveKTime: '24:14', photoUrl: SAMPLE_PHOTOS[2] },
];

const SEED_WOMEN: Array<Omit<GridClaim, 'gender' | 'claimedAt'>> = [
  { position: 1, name: 'Ananya Sen', handle: '@ananyasen.run', club: 'THE KINETIC CLUB', fiveKTime: '18:34', photoUrl: SAMPLE_PHOTOS[3] },
  { position: 2, name: 'Meera Krishnan', handle: '@meerak.pace', club: 'KINETIC BLR', fiveKTime: '18:52', photoUrl: SAMPLE_PHOTOS[2] },
  { position: 3, name: 'Rhea Kapoor', handle: '@rhearuns', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '19:15', photoUrl: SAMPLE_PHOTOS[4] },
  { position: 5, name: 'Tara Bhatia', handle: '@tarabhatia', club: 'THE KINETIC CLUB', fiveKTime: '19:48', photoUrl: SAMPLE_PHOTOS[5] },
  { position: 8, name: 'Ishita Desai', handle: '@ishitadesai', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '20:19', photoUrl: SAMPLE_PHOTOS[1] },
  { position: 12, name: 'Kavya Nair', handle: '@kavyanair.run', club: 'KINETIC BLR', fiveKTime: '20:54', photoUrl: SAMPLE_PHOTOS[3] },
  { position: 16, name: 'Naina Grover', handle: '@nainagrover', club: 'DELHI PACE DEPT', fiveKTime: '21:20', photoUrl: SAMPLE_PHOTOS[2] },
  { position: 21, name: 'Sanya Bedi', handle: '@sanyabedi', club: 'THE KINETIC CLUB', fiveKTime: '21:55', photoUrl: SAMPLE_PHOTOS[0] },
  { position: 30, name: 'Diya Chatterjee', handle: '@diyac.run', club: 'DELHI PACE DEPT', fiveKTime: '22:42', photoUrl: SAMPLE_PHOTOS[4] },
  { position: 45, name: 'Aisha Khan', handle: '@aishakhan.fit', club: 'MUMBAI MILES MOSHPIT', fiveKTime: '23:31', photoUrl: SAMPLE_PHOTOS[5] },
  { position: 60, name: 'Priya Verma', handle: '@priyaverma', club: 'THE KINETIC CLUB', fiveKTime: '24:22', photoUrl: SAMPLE_PHOTOS[1] },
  { position: 82, name: 'Neha Joshi', handle: '@nehajoshi', club: 'KINETIC BLR', fiveKTime: '25:48', photoUrl: SAMPLE_PHOTOS[2] },
  { position: 100, name: 'Riya Malhotra', handle: '@riya.p100', club: 'DELHI PACE DEPT', fiveKTime: '26:50', photoUrl: SAMPLE_PHOTOS[3] },
];

export const INITIAL_CLAIMS: Record<GenderGrid, Record<number, GridClaim>> = {
  men: Object.fromEntries(
    SEED_MEN.map((c) => [c.position, { ...c, gender: 'men', claimedAt: '2026-12-20T18:00:00Z', moderated: true }])
  ),
  women: Object.fromEntries(
    SEED_WOMEN.map((c) => [c.position, { ...c, gender: 'women', claimedAt: '2026-12-20T18:00:00Z', moderated: true }])
  ),
};

export function computeClubStandings(claims: Record<GenderGrid, Record<number, GridClaim>>): ClubStanding[] {
  const cities: Record<string, string> = {
    'THE KINETIC CLUB': 'NEW DELHI',
    'DELHI PACE DEPT': 'NEW DELHI',
    'MUMBAI MILES MOSHPIT': 'MUMBAI',
    'KINETIC BLR': 'BENGALURU',
  };
  const map = new Map<string, ClubStanding>();
  (['men', 'women'] as GenderGrid[]).forEach((g) => {
    Object.values(claims[g]).forEach((c) => {
      const key = c.club.toUpperCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          club: key,
          city: cities[key] ?? 'INDIA',
          claims: 1,
          weeklyDelta: c.isUser ? 1 : (key.includes('KINETIC') ? 4 : key.includes('MUMBAI') ? 2 : 1),
          topPosition: c.position,
        });
      } else {
        existing.claims += 1;
        existing.topPosition = Math.min(existing.topPosition, c.position);
        if (c.isUser) existing.weeklyDelta += 1;
      }
    });
  });
  return Array.from(map.values()).sort((a, b) => b.claims - a.claims || a.topPosition - b.topPosition);
}

// TODO: Connect backend API (Supabase / Firebase / REST) to persist claims,
// enforce one claim per Instagram handle, and handle challenge rivalries.
export const STORAGE_KEY = 'kinetic_prix_grid_claims_v2';
