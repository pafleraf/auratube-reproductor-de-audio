import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab } from '../types';
import {
  ButtonScale,
  NightDimSettings,
  STORAGE_KEYS,
  ThemeMode,
} from '../domain/storageKeys';
import { computeEffectiveThemeState } from '../domain/playback';
import { usePersistedState } from './usePersistedState';

interface UseAppearanceOptions {
  notify: (text: string, type?: 'info' | 'error') => void;
}

export function useAppearance({ notify }: UseAppearanceOptions) {
  const [isMobileLandscape, setIsMobileLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth > window.innerHeight &&
      (window.innerHeight <= 560 || window.innerWidth < 1024)
    );
  });

  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 1024;
  });

  const [leftSplitPct, setLeftSplitPct] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SPLIT_PCT);
      const parsed = saved ? parseFloat(saved) : 42;
      return Number.isFinite(parsed) && parsed >= 30 && parsed <= 58 ? parsed : 42;
    } catch {
      return 42;
    }
  });

  const [rightBtnScale, setRightBtnScale] = useState<ButtonScale>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BTN_SCALE) as ButtonScale | null;
      return saved === 'sm' || saved === 'md' || saved === 'lg' ? saved : 'md';
    } catch {
      return 'md';
    }
  });

  const splitContainerRef = useRef<HTMLElement | null>(null);
  const isDraggingSplitRef = useRef<boolean>(false);

  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => {
    if (
      typeof window !== 'undefined' &&
      window.innerWidth > window.innerHeight &&
      (window.innerHeight <= 560 || window.innerWidth < 1024)
    ) {
      return 'playlists';
    }
    return 'player';
  });
  const [tabTransitionDir, setTabTransitionDir] = useState<'forward' | 'backward'>('forward');

  const setActiveTab = useCallback((next: ActiveTab | ((prev: ActiveTab) => ActiveTab)) => {
    setActiveTabState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (resolved !== prev) {
        const order: Record<ActiveTab, number> = {
          player: 0,
          queue: 1,
          channels: 2,
          playlists: 3,
          history: 4,
        };
        setTabTransitionDir(order[resolved] >= order[prev] ? 'forward' : 'backward');
      }
      return resolved;
    });
  }, []);

  const tabTransitionClass =
    tabTransitionDir === 'forward' ? 'tab-transition-forward' : 'tab-transition-backward';

  useEffect(() => {
    const updateViewportMode = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const mobileLand = w > h && (h <= 560 || w < 1024);
      const desk = w >= 1024 && !mobileLand;
      setIsMobileLandscape(mobileLand);
      setIsDesktop(desk);
      if (mobileLand) {
        setActiveTab((prev) => (prev === 'player' ? 'playlists' : prev));
      }
    };

    updateViewportMode();
    window.addEventListener('resize', updateViewportMode);
    window.addEventListener('orientationchange', updateViewportMode);
    return () => {
      window.removeEventListener('resize', updateViewportMode);
      window.removeEventListener('orientationchange', updateViewportMode);
    };
  }, [setActiveTab]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SPLIT_PCT, String(leftSplitPct));
    } catch {
      // ignore
    }
  }, [leftSplitPct]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BTN_SCALE, rightBtnScale);
    } catch {
      // ignore
    }
  }, [rightBtnScale]);

  const handleStartDragSplit = useCallback((clientX: number) => {
    isDraggingSplitRef.current = true;
    const onMove = (x: number) => {
      if (!isDraggingSplitRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((x - rect.left) / rect.width) * 100;
      const clamped = Math.round(Math.min(58, Math.max(30, rawPct)));
      setLeftSplitPct(clamped);
    };
    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0].clientX);
    };
    const handleEnd = () => {
      isDraggingSplitRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
    };
    onMove(clientX);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleEnd);
  }, []);

  const isSplitLayout = isMobileLandscape || isDesktop;
  const rightActiveTab: ActiveTab =
    activeTab === 'player' ? (isMobileLandscape ? 'playlists' : 'queue') : activeTab;

  const rActionBtnClass =
    rightBtnScale === 'sm'
      ? 'min-h-[30px] px-2 text-[11px] rounded-lg'
      : rightBtnScale === 'lg'
      ? 'min-h-[42px] px-3.5 text-xs sm:text-sm rounded-xl'
      : 'min-h-[36px] px-2.5 text-xs rounded-xl';

  const rIconBtnClass =
    rightBtnScale === 'sm'
      ? 'min-h-[30px] min-w-[30px] rounded-md'
      : rightBtnScale === 'lg'
      ? 'min-h-[44px] min-w-[42px] rounded-xl'
      : 'min-h-[36px] min-w-[36px] rounded-lg';

  const rRowArtworkClass =
    rightBtnScale === 'sm'
      ? 'w-9 h-9 rounded-lg'
      : rightBtnScale === 'lg'
      ? 'w-12 h-12 rounded-xl'
      : 'w-10 h-10 rounded-xl';

  // Theme Mode & System Dark Preference
  const [themeMode, setThemeMode] = usePersistedState<ThemeMode>(
    STORAGE_KEYS.THEME_MODE,
    'system',
    {
      debounceMs: 50,
      serialize: (val) => val,
      deserialize: (raw) =>
        raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system',
    }
  );

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    setSystemPrefersDark(mql.matches);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  // Automatic System-Time Nocturnal Dimmer & Pure OLED Settings
  const [nightDim, setNightDim] = useState<NightDimSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NIGHT_DIM);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<NightDimSettings>;
        return {
          mode:
            parsed.mode === 'auto' || parsed.mode === 'forced' || parsed.mode === 'off'
              ? parsed.mode
              : 'auto',
          startHour:
            typeof parsed.startHour === 'number' && parsed.startHour >= 0 && parsed.startHour <= 23
              ? parsed.startHour
              : 20,
          endHour:
            typeof parsed.endHour === 'number' && parsed.endHour >= 0 && parsed.endHour <= 23
              ? parsed.endHour
              : 7,
          dimLevelPct:
            typeof parsed.dimLevelPct === 'number'
              ? Math.min(75, Math.max(15, parsed.dimLevelPct))
              : 40,
          pureOledBlack: typeof parsed.pureOledBlack === 'boolean' ? parsed.pureOledBlack : true,
        };
      }
    } catch {
      // fallback
    }
    return {
      mode: 'auto',
      startHour: 20,
      endHour: 7,
      dimLevelPct: 40,
      pureOledBlack: true,
    };
  });

  const [systemClock, setSystemClock] = useState<{ hour: number; formatted: string }>(() => {
    const now = new Date();
    return {
      hour: now.getHours(),
      formatted: now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NIGHT_DIM, JSON.stringify(nightDim));
    } catch {
      // ignore
    }
  }, [nightDim]);

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      setSystemClock({
        hour: now.getHours(),
        formatted: now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      });
    };
    syncClock();
    const interval = setInterval(syncClock, 15000);
    window.addEventListener('focus', syncClock);
    document.addEventListener('visibilitychange', syncClock);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', syncClock);
      document.removeEventListener('visibilitychange', syncClock);
    };
  }, []);

  const themeState = useMemo(
    () => computeEffectiveThemeState(themeMode, systemPrefersDark, nightDim, systemClock.hour),
    [themeMode, systemPrefersDark, nightDim, systemClock.hour]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', themeState.isDarkTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeState.themeColorHex);
    }
  }, [themeState.isDarkTheme, themeState.themeColorHex]);

  // Real-time network connectivity state monitoring navigator.onLine
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOnline(true);
      notify('Conexión restablecida');
    };
    const handleOffline = () => {
      setIsOnline(false);
      notify('Sin conexión a Internet. El streaming de audio puede detenerse.', 'error');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [notify]);

  return {
    isMobileLandscape,
    isDesktop,
    isSplitLayout,
    leftSplitPct,
    setLeftSplitPct,
    splitContainerRef,
    handleStartDragSplit,
    activeTab,
    setActiveTab,
    rightActiveTab,
    tabTransitionClass,
    rightBtnScale,
    setRightBtnScale,
    rActionBtnClass,
    rIconBtnClass,
    rRowArtworkClass,
    themeMode,
    setThemeMode,
    systemPrefersDark,
    nightDim,
    setNightDim,
    systemClock,
    isDarkTheme: themeState.isDarkTheme,
    isScheduledNightNow: themeState.isScheduledNightNow,
    isNightDimActive: themeState.isNightDimActive,
    isPureOledActive: themeState.isPureOledActive,
    isOnline,
  };
}
