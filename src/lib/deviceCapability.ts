export interface DeviceProfile {
  isMobile: boolean;
  isLowEnd: boolean;
  hasWebGL: boolean;
  reducedMotion: boolean;
  pixelRatioCap: number;
  stadiumDetailScale: number;
}

let cachedProfile: DeviceProfile | null = null;

export function detectDeviceProfile(): DeviceProfile {
  if (cachedProfile) return cachedProfile;

  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

  const reducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const isLowEnd = mem <= 3 || cores <= 4;

  let hasWebGL = false;
  try {
    const c = document.createElement('canvas');
    hasWebGL = Boolean(
      c.getContext('webgl', { antialias: false }) ||
      c.getContext('experimental-webgl')
    );
  } catch {
    hasWebGL = false;
  }

  cachedProfile = {
    isMobile,
    isLowEnd,
    hasWebGL: hasWebGL && !reducedMotion,
    reducedMotion,
    pixelRatioCap: Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5),
    stadiumDetailScale: isLowEnd ? 0.45 : isMobile ? 0.62 : 1.0,
  };
  return cachedProfile;
}
